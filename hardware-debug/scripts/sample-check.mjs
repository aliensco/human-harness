import {sample,inspect} from './planner.mjs';
const chunks=[];
for await(const chunk of process.stdin)chunks.push(chunk);
const {plan,serial}=JSON.parse(Buffer.concat(chunks).toString('utf8'));
if(typeof serial==='string'){
  console.log(JSON.stringify(inspect(plan,serial)));
}else{
  const example=sample(plan);
  if(!inspect(plan,example).values || inspect(plan,example.replace('HH END','')).values)
    throw Error('Serial sample contract failed');
  console.log(JSON.stringify({ok:true,scope:'software-only',measurements:plan.wanted}));
}
