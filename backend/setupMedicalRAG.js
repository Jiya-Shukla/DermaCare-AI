require('dotenv').config();
const dns = require('dns');
const net = require('net');
dns.setDefaultResultOrder('ipv4first');
net.setDefaultAutoSelectFamily(false);

const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Pehle se bana hua store (naya nahi banana)
const STORE = process.env.GEMINI_FILE_SEARCH_STORE || 'fileSearchStores/teststore-wu4zlp5jrmj3';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function uploadWithRetry(file, name) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      let op = await ai.fileSearchStores.uploadToFileSearchStore({
        file,
        fileSearchStoreName: STORE,
        config: { displayName: name },
      });
      while (!op.done) {
        await sleep(3000);
        op = await ai.operations.get({ operation: op });
      }
      return true;
    } catch (e) {
      console.log(`  attempt ${attempt} fail:`, e.message, e.cause ? '(' + e.cause.code + ')' : '');
      await sleep(attempt * 3000);
    }
  }
  return false;
}

(async () => {
  console.log('Store:', STORE);
  const dir = path.join(__dirname, 'medical-docs');
  const files = fs.readdirSync(dir).filter((f) => /\.(txt|md|pdf)$/i.test(f));
  console.log('Files mile:', files.length);

  for (const f of files) {
    console.log('Upload ho raha hai:', f);
    const ok = await uploadWithRetry(path.join(dir, f), f);
    console.log(ok ? '  done' : '  FAILED');
  }
  console.log('\n.env me ye daalo:\nGEMINI_FILE_SEARCH_STORE=' + STORE);
})();