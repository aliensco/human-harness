import {plan,firmware} from './planner.mjs';
const chunks=[];
for await(const chunk of process.stdin)chunks.push(chunk);
const {goal,inventory,catalog}=JSON.parse(Buffer.concat(chunks).toString('utf8'));
const p=plan(goal,inventory,catalog);
process.stdout.write(JSON.stringify({plan:p,sketch:p.ready?firmware(p):null}));
