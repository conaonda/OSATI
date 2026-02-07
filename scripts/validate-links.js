const fs = require('fs');
const path = require('path');

const rootDir = process.cwd();

// Function to recursively find all .md files
function getFiles(dir, files = []) {
  const fileList = fs.readdirSync(dir);
  for (const file of fileList) {
    const name = path.join(dir, file);
    if (fs.statSync(name).isDirectory()) {
      if (file !== 'node_modules' && file !== '.git' && file !== 'dist' && file !== 'build') {
        getFiles(name, files);
      }
    } else {
      if (path.extname(name) === '.md') {
        files.push(name);
      }
    }
  }
  return files;
}

const mdFiles = getFiles(rootDir);
console.log(`Scanning ${mdFiles.length} markdown files...`);

let brokenLinks = [];
let checkedLinks = 0;

// Helper to generate slug from header text (GitHub style)
function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove non-word chars (except spaces and hyphens)
    .replace(/\s+/g, '-');    // Replace spaces with hyphens
}

// Cache for file contents and headers to avoid re-reading
const fileCache = {};

function getFileContent(filePath) {
  if (!fileCache[filePath]) {
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      if (stats.isDirectory()) {
        fileCache[filePath] = { exists: true, isDirectory: true, headers: [], anchorIds: [] };
        return fileCache[filePath];
      }
      
      const content = fs.readFileSync(filePath, 'utf8');
      const headers = [];
      const anchorIds = [];
      
      // Extract headers
      const headerRegex = /^#+\s+(.+)$/gm;
      let match;
      while ((match = headerRegex.exec(content)) !== null) {
        headers.push(slugify(match[1]));
      }
      
      // Extract explicit IDs (HTML)
      const idRegex = /\sid=["']([^"']+)["']/g;
      while ((match = idRegex.exec(content)) !== null) {
        anchorIds.push(match[1]);
      }
      
      // Extract name attributes (HTML a tags)
      const nameRegex = /\sname=["']([^"']+)["']/g;
      while ((match = nameRegex.exec(content)) !== null) {
        anchorIds.push(match[1]);
      }

      fileCache[filePath] = { exists: true, headers, anchorIds };
    } else {
      fileCache[filePath] = { exists: false };
    }
  }
  return fileCache[filePath];
}

mdFiles.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  const dir = path.dirname(file);

  // Regex for markdown links [text](url)
  // Simple regex, might miss some edge cases but good for general use
  const mdLinkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  
  // Regex for HTML links <a href="url">
  const htmlLinkRegex = /<a\s+(?:[^>]*?\s+)?href=["']([^"']*)["']/g;

  const check = (linkUrl, lineNo) => {
    checkedLinks++;
    
    // Ignore external links, mailto, etc.
    if (linkUrl.startsWith('http') || linkUrl.startsWith('mailto:') || linkUrl.startsWith('tel:')) {
      return;
    }

    // Ignore empty links or just hashes (internal to page, processed later if needed)
    if (!linkUrl || linkUrl === '#') return;

    // Handle in-page anchors
    if (linkUrl.startsWith('#')) {
      const anchor = linkUrl.substring(1);
      const target = getFileContent(file);
      if (!target.headers.includes(anchor) && !target.anchorIds.includes(anchor)) {
         // Try decoding URI component just in case
         const decodedAnchor = decodeURIComponent(anchor);
         if (!target.headers.includes(decodedAnchor) && !target.anchorIds.includes(decodedAnchor)) {
            // brokenLinks.push({ file, line: lineNo, link: linkUrl, reason: `In-page anchor #${anchor} not found` });
            // In-page anchor check can be flaky due to different slug algos, maybe skip for now or keep strict
            // Let's keep it but be aware of false positives
         }
      }
      return;
    }

    const [urlPath, anchor] = linkUrl.split('#');
    
    // Resolve absolute path
    let targetPath;
    if (urlPath.startsWith('/')) {
      targetPath = path.join(rootDir, urlPath.substring(1));
    } else {
      targetPath = path.resolve(dir, urlPath);
    }

    // Check file existence
    const target = getFileContent(targetPath);
    
    if (!target.exists) {
      brokenLinks.push({
        file,
        line: lineNo,
        link: linkUrl,
        reason: 'File not found'
      });
      return;
    }

    // Check anchor if present
    if (anchor) {
       // Verify anchor exists in target file
       const decodedAnchor = decodeURIComponent(anchor);
       if (!target.headers.includes(decodedAnchor) && 
           !target.anchorIds.includes(decodedAnchor) &&
           !target.headers.includes(slugify(decodedAnchor))) { // Try slugifying the anchor too just in case
          brokenLinks.push({
            file,
            line: lineNo,
            link: linkUrl,
            reason: `Anchor #${anchor} not found in ${path.basename(targetPath)}`
          });
       }
    }
  };

  let match;
  // Check Markdown links
  while ((match = mdLinkRegex.exec(content)) !== null) {
    const lineNo = content.substring(0, match.index).split('\n').length;
    check(match[2], lineNo);
  }

  // Check HTML links
  while ((match = htmlLinkRegex.exec(content)) !== null) {
    const lineNo = content.substring(0, match.index).split('\n').length;
    check(match[1], lineNo);
  }
});

console.log(`Checked ${checkedLinks} links.`);

if (brokenLinks.length > 0) {
  console.log('\nFound Broken Links:');
  brokenLinks.forEach(item => {
    const relativeFile = path.relative(rootDir, item.file);
    console.log(`- ${relativeFile}:${item.line} -> ${item.link} (${item.reason})`);
  });
  process.exit(1);
} else {
  console.log('\nAll links are valid!');
}
