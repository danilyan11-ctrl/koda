// Optional one-off asset compiler for the outdoor tour. Output only local
// geometry (metres) and public map labels. © OpenStreetMap contributors, ODbL 1.0.
async function compile(){
const south=55.74955,west=37.7759,north=55.7586,east=37.7867
const query='[out:json][timeout:35][bbox:'+ [south,west,north,east].join(',')+'];(way[building];way[highway];way[leisure=park];node[railway=subway_entrance];node[highway=crossing];node[highway=bus_stop];node[natural=tree];);(._;>;);out body;'
let data;
for(const url of ['https://api.openstreetmap.org/api/0.6/map.json?bbox='+[west,south,east,north].join(','),'https://overpass-api.de/api/interpreter?data='+encodeURIComponent(query),'https://overpass.kumi.systems/api/interpreter?data='+encodeURIComponent(query)]){
try{
const r=await fetch(url,{headers:{'User-Agent':'KodaPerovoRouteBuilder/1.0 (+https://github.com/danilyan11-ctrl/koda)'},signal:AbortSignal.timeout(46000)})
if(!r.ok)throw Error('HTTP '+r.status)
data=(await r.json()).elements;if(data?.length)break
}catch(e){console.log('Map build',new URL(url).hostname,e.message)}
}
if(!data?.length)throw Error('No street data')
let n=new Map(),list=[]
for(let {type,id,lat,lon,tags:t={}} of data)if(type==='node'){
const p=[Math.round((lon-37.78)*627800),Math.round((lat-55.75)*1113100)];n.set(id,p)
if(t.railway==='subway_entrance'||t.highway==='crossing'||t.highway==='bus_stop'||t.natural==='tree')list.push([t.railway||t.highway||t.natural,p,t.ref||t.name||'',t.crossing||''])
}
for(let {type,nodes,tags:t={}} of data)if(type==='way'&&nodes&&(t.highway||t.building||t.leisure==='park')){
if(t.highway&&(!['footway','pedestrian','path','steps','living_street','service','residential','road','secondary','primary','tertiary','unclassified','cycleway','primary_link','secondary_link','tertiary_link','trunk','trunk_link'].includes(t.highway)||t.access==='private'||t.foot==='no'||t.tunnel==='yes'||+t.layer<0))continue
const p=nodes.map(i=>n.get(i));if(p.some(q=>!q))continue
list.push(t.building?['b',p,+t['building:levels']||0,t['addr:street']||'',t['addr:housenumber']||'',t['building:colour']||'',t['building:material']||'']:t.highway?['r',p,t.highway,t.name||'',t.footway||'',+t.lanes||0,t.access||'']:['p',p])
}
const fs=require('node:fs');let json=JSON.stringify(list);fs.writeFileSync('perovo.json',json)
console.log('Map build',list.length,json.length,'© OpenStreetMap contributors https://www.openstreetmap.org/copyright')
for(let i=0;i<json.length;i+=3200)console.log('OSM#'+json.slice(i,i+3200)+'#END')
}
compile().catch(e=>{console.error(e);process.exitCode=1})
