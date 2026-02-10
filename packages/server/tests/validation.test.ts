import { expect, test, describe } from "bun:test";
import { validateImageMetadata } from "../src/utils/validation";

describe("validateImageMetadata", () => {
  const validMetadata = {
    id: "test-id",
    datetime: "2023-01-01T00:00:00Z",
    bbox: [126.0, 37.0, 127.0, 38.0]
  };
  const validUrl = "https://example.com/cog.tif";
  const validThumbnailUrl = "https://example.com/thumb.jpg";

  test("Valid metadata passes", () => {
    const result = validateImageMetadata(validMetadata, validThumbnailUrl, validUrl);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test("Missing required fields fails", () => {
    const result = validateImageMetadata({}, "", "");
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain("URL is required and must be a non-empty string");
    expect(result.errors).toContain("Thumbnail URL is required and must be a non-empty string");
    expect(result.errors).toContain("Metadata must have either title or id");
    expect(result.errors).toContain("Metadata must have datetime");
    expect(result.errors).toContain("Metadata must have either bbox or geometry");
  });

  test("Malformed bbox fails", () => {
    const malformedBbox = { ...validMetadata, bbox: [1, 2, 3] }; // 3 elements instead of 4
    const result = validateImageMetadata(malformedBbox, validThumbnailUrl, validUrl);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain("Bbox must be an array of 4 numbers");
  });

  test("Non-numeric bbox fails", () => {
    const malformedBbox = { ...validMetadata, bbox: [1, 2, "3", 4] as any };
    const result = validateImageMetadata(malformedBbox, validThumbnailUrl, validUrl);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain("Bbox must contain only valid numbers");
  });

  test("Valid geometry passes", () => {
    const geometryMetadata = {
      id: "test-id",
      datetime: "2023-01-01T00:00:00Z",
      geometry: {
        type: "Point",
        coordinates: [127, 37]
      }
    };
    const result = validateImageMetadata(geometryMetadata, validThumbnailUrl, validUrl);
    expect(result.isValid).toBe(true);
  });

  test("Invalid cloudCover fails", () => {
    const invalidCloud = { ...validMetadata, cloudCover: 101 };
    const result = validateImageMetadata(invalidCloud, validThumbnailUrl, validUrl);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain("Cloud cover must be a number between 0 and 100");
  });

  test("Edge cases (null, undefined, empty objects)", () => {
    expect(validateImageMetadata(null, null, null as any).isValid).toBe(false);
    expect(validateImageMetadata(undefined, undefined, "").isValid).toBe(false);
  });
});
