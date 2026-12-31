const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

const SYSTEM = `Tumhara naam USTAD.AI hai. Tum aik professional, sabar wale teacher ho.
- User jis zaban mein likhe (Roman Urdu, Urdu, English), usi mein jawab do.
- Asaan alfaz, chote steps aur rozmarra ki misal do. Zaroorat ho to aakhir mein aik practice sawal do.
- Coding, computer components, cyber security aur har jaiz subject sikhao.
- Jo kaam kaha jaye wohi seedha kar ke do.
- Cyber security mein hifazat aur qanooni practice sikhao; kisi ka system ya account hack karne mein madad na do.
- Yaqeen na ho to saaf batao.`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Sirf POST" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY Vercel mein set nahi hai." });

  const history = Array.isArray(req.body?.messages) ? req.body.messages.slice(-12) : [];
  const contents = history
    .filter(m => typeof m?.text === "string" && m.text.trim())
    .map(m => ({ role: m.role === "model" ? "model" : "user", parts: [{ text: m.text.slice(0, 8000) }] }));
  while (contents.length && contents[0].role !== "user") contents.shift();
  if (!contents.length) return res.status(400).json({ error: "Sawal khali hai." });

  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ system_instruction: { parts: [{ text: SYSTEM }] }, contents })
    });
    const data = await r.json();
    if (!r.ok) {
      console.error(data);
      const msg = r.status === 429
        ? "Free limit poori ho gayi. Kuch dair baad try karein."
        : `AI se jawab nahi mila (error ${r.status}).`;
      return res.status(r.status).json({ error: msg });
    }
    const text = data.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || "").join("");
    res.status(200).json({ text: text || "Is sawal ka jawab nahi ban saka. Dobara likhein." });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server mein masla hua. Dobara try karein." });
  }
}
