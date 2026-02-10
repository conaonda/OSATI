import { expect, test, describe } from "bun:test";
import { buildImageFilterQuery, FilterParams } from "../src/utils/query-builder";

describe("buildImageFilterQuery", () => {
  test("should return default query with is_valid = 1", () => {
    const { whereClause, queryParams } = buildImageFilterQuery({});
    expect(whereClause).toContain("1=1");
    expect(whereClause).toContain("is_valid = 1");
    expect(queryParams).toHaveLength(0);
  });

  test("should include invalid images when requested", () => {
    const { whereClause } = buildImageFilterQuery({ includeInvalid: true });
    expect(whereClause).not.toContain("is_valid = 1");
  });

  test("should handle date range", () => {
    const params: FilterParams = {
      startDate: "2023-01-01",
      endDate: "2023-01-31"
    };
    const { whereClause, queryParams } = buildImageFilterQuery(params);
    expect(whereClause).toContain("json_extract(metadata, '$.datetime') >= ?");
    expect(whereClause).toContain("json_extract(metadata, '$.datetime') <= ?");
    expect(queryParams).toEqual(["2023-01-01", "2023-01-31T23:59:59Z"]);
  });

  test("should handle max cloud cover", () => {
    const { whereClause, queryParams } = buildImageFilterQuery({ maxCloudCover: 20 });
    expect(whereClause).toContain("CAST(json_extract(metadata, '$.cloudCover') AS REAL) <= ?");
    expect(queryParams).toEqual([20]);
  });

  test("should handle multiple sources", () => {
    const { whereClause, queryParams } = buildImageFilterQuery({ sources: ["sentinel-2", "landsat-8"] });
    expect(whereClause).toContain("json_extract(metadata, '$.sourceId') IN (?,?)");
    expect(queryParams).toEqual(["sentinel-2", "landsat-8"]);
  });

  test("should handle series ID", () => {
    const { whereClause, queryParams } = buildImageFilterQuery({ seriesId: "mgrs:52SDG" });
    expect(whereClause).toContain("series_id = ?");
    expect(queryParams).toEqual(["mgrs:52SDG"]);
  });

  test("should handle point intersection", () => {
    const { whereClause, queryParams } = buildImageFilterQuery({ point: { lat: 37.5, lng: 127.0 } });
    expect(whereClause).toContain("CAST(json_extract(metadata, '$.bbox[0]') AS REAL) <= ?");
    expect(queryParams).toEqual([127.0, 127.0, 37.5, 37.5]);
  });

  test("should handle bbox intersection", () => {
    const { whereClause, queryParams } = buildImageFilterQuery({ bbox: [126, 37, 128, 38] });
    expect(whereClause).toContain("NOT (");
    expect(queryParams).toEqual([126, 128, 37, 38]);
  });

  test("should prevent SQL injection by using placeholders", () => {
    const maliciousInput = "'; DROP TABLE images; --";
    const { whereClause, queryParams } = buildImageFilterQuery({ seriesId: maliciousInput });
    expect(whereClause).toContain("series_id = ?");
    expect(queryParams).toEqual([maliciousInput]);
  });

  test("should handle complex filter combinations", () => {
    const params: FilterParams = {
      startDate: "2023-01-01",
      maxCloudCover: 10,
      sources: ["s2"],
      bbox: [120, 30, 130, 40]
    };
    const { whereClause, queryParams } = buildImageFilterQuery(params);
    expect(whereClause).toContain("1=1");
    expect(whereClause).toContain("is_valid = 1");
    expect(whereClause).toContain(">= ?");
    expect(whereClause).toContain("<= ?");
    expect(whereClause).toContain("IN (?)");
    expect(whereClause).toContain("NOT (");
    expect(queryParams).toHaveLength(7);
  });
});
