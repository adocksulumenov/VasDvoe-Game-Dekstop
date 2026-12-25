const b = await js(`(()=>{const u=new Uint8Array(window.G.gi.data.buffer);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)})()`);
process.getBuiltinModule('fs').writeFileSync('assets/gi.bin', Buffer.from(b, 'base64')); log('gi saved', b.length); log(await js(`JSON.stringify(G.laps)`));
