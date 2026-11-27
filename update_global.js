const fs = require('fs');
const path = require('path');

const files = fs.readdirSync('.').filter(f => f.endsWith('.html'));

const phoneNewDisplay = '+91 98235 55761';
const phoneNewTel = '+919823555761';

const socialReplacements = [
  [/https?:\/\/(?:www\.)?instagram\.com\/dreamspacearchitects\/?/g, 'https://www.instagram.com/dreamspace_architects_pune/'],
  [/https?:\/\/(?:www\.)?facebook\.com\/dreamspacearchitects\/?/g, 'https://www.facebook.com/people/Dreamspace-Architects/100085934891922/'],
  [/https?:\/\/(?:www\.)?linkedin\.com\/company\/dreamspacearchitects\/?/g, 'https://www.linkedin.com/company/dream-space-architects-pune/'],
  [/https?:\/\/(?:www\.)?youtube\.com\/@dreamspacearchitects\/?/g, 'https://www.youtube.com/@DreamSpaceArchitectsPune'],
];

files.forEach(filename => {
  let content = fs.readFileSync(filename, 'utf8');
  let orig = content;

  // replace overlay phone
  content = content.replace(
    /<a\s+href="tel:\+?919822000000"\s+class="overlay-phone">.*?<\/a>/g,
    `<a href="tel:${phoneNewTel}" class="overlay-phone">${phoneNewDisplay}</a>`
  );
  content = content.replace(/tel:\+?919822000000/g, `tel:${phoneNewTel}`);
  content = content.replace(/\+91\s*98220\s*00000/g, phoneNewDisplay);
  content = content.replace(/\+91 \(Pune Studio\)/g, phoneNewDisplay);

  for (const [pattern, repl] of socialReplacements) {
    content = content.replace(pattern, repl);
  }

  if (content !== orig) {
    fs.writeFileSync(filename, content, 'utf8');
    console.log(`Updated ${filename}`);
  }
});

console.log('Finished updating global phone and socials.');
