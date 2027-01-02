// Colours, letters and layouts of the ready bag designs. Used by the design tool (auto-design.js) and the live bag on the home page (live-bag.js).
import {contrast} from "./bag-models.js?v=22";

export const CLOTH={Red:"#a61b1b",Maroon:"#6d1a24",Orange:"#c2410c",Yellow:"#f2c417",Green:"#14603a",Blue:"#1c3f94",Purple:"#5b2a78",Pink:"#b0205f",Black:"#1b1d22",White:"#ffffff","Milky White":"#f4f0e5",Brown:"#8b5a2b"};
export const FONTS={Arial:'"Mukta","Noto Sans Devanagari",sans-serif',Georgia:'"Playfair Display","Tiro Devanagari Marathi",serif',Verdana:'"Outfit","Mukta",sans-serif',Impact:'"Anton","Yatra One",sans-serif',Sign:'"Yatra One","Tiro Devanagari Marathi",serif'};
// bag colour, print colour, second colour
export const PALETTES=[["White","#8a1216","#d9620b"],["Maroon","#fff6e4","#f0c05a"],["Black","#e9e6df","#d9ad4f"],["Milky White","#14603a","#c2410c"],["Yellow","#1b1a1c","#a61b1b"],["Blue","#ffffff","#ffd257"],["Green","#fffaf0","#ffd257"],["White","#1c3f94","#c2410c"],["Purple","#ffffff","#f7b9d4"],["Milky White","#6d1a24","#b98d3f"],["Orange","#ffffff","#ffe08a"],["White","#1b1d22","#b98d3f"]];
export const ORDER=["classic","band","border","badge","pattern","flowers"];
const TYPE=["Georgia","Impact","Arial","Verdana"],MARATHI=["Sign","Impact","Arial","Sign"];
export const letters=(text,n)=>(/[\u0900-\u097F]/.test(text)?MARATHI:TYPE)[n%4];
// print colours for a bag that keeps its own colour
export const ownPalette=(name,n,list=PALETTES)=>{const same=list.filter(p=>p[0]===name);return same.length?same[n%same.length]:[name,"#fffaf0","#ffd257"];};
// the first colour that can be read on this cloth
export const pick=(cloth,...inks)=>inks.find(c=>c&&contrast(c,cloth)>=4)||(contrast("#1b1a1c",cloth)>=contrast("#fffaf0",cloth)?"#1b1a1c":"#fffaf0");
export const second=(cloth,accent,ink)=>accent&&contrast(accent,cloth)>=1.8?accent:ink;
