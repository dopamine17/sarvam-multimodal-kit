import {listen} from './companion.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const languages = {gu:'Gujarati',hi:'Hindi',mr:'Marathi',bn:'Bengali',pa:'Punjabi',ta:'Tamil',te:'Telugu',kn:'Kannada',ml:'Malayalam',od:'Odia'};
const message = process.argv[2] || 'The library closes at three today. Please return your books before lunch.';
const dir = process.argv[3] || 'audio';
await mkdir(dir,{recursive:true});
const samples=[];
for(const [code,name] of Object.entries(languages)){
  const {text}=await listen(message,code+'-IN',dir+'/'+code+'.wav');
  samples.push({code,name,text});
  console.log(name,text);
}
await writeFile(dir+'/notice.json',JSON.stringify({message,samples},null,2),{flag:'wx'});
