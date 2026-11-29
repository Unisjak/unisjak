// Netlify Scheduled Function: conv-sweep – hvert minut. Sender forfaldne notifikationer (fx mail til bygherre, der ikke har set beskeden efter 5 min).
import { processQueue } from './_lib/conv.mjs';

export default async () => {
  try { const r = await processQueue(process.env); if (r && (r.claimed || r.error)) console.log('conv-sweep', JSON.stringify(r)); }
  catch (e) { console.error('conv-sweep', e && e.message); }
};
export const config = { schedule: '* * * * *' };
