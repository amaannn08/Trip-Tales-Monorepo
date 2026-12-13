import { createServer } from "node:http";
import { pipeline } from "@huggingface/transformers";
const model = await pipeline(
  "feature-extraction",
  process.env.MODEL_DIR || "./model",
  { dtype: "q8", device: "cpu" },
);
createServer(async (req, res) => {
  try {
    if (
      req.method !== "POST" ||
      (process.env.EMBEDDING_TOKEN &&
        req.headers.authorization !== "Bearer " + process.env.EMBEDDING_TOKEN)
    )
      return res.writeHead(403).end();
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 100000) return res.writeHead(413).end();
    }
    const { input, kind, heading } = JSON.parse(body);
    if (
      typeof input !== "string" ||
      !["passage", "query", "document"].includes(kind)
    )
      return res.writeHead(400).end();

    async function encode(text) {
      const result = await model(text, { pooling: "mean", normalize: true });
      return Array.from(result.data);
    }
    let output;
    if (kind === "document") {
      const tokens = model.tokenizer.encode(input, {
        add_special_tokens: false,
      });
      const title = model.tokenizer.decode(
        model.tokenizer
          .encode(heading, { add_special_tokens: false })
          .slice(0, 80),
      );
      output = [];
      for (let offset = 0; offset < tokens.length; offset += 320) {
        const chunk = model.tokenizer.decode(
          tokens.slice(offset, offset + 384),
        );
        output.push(await encode("passage: " + title + " " + chunk));
        if (offset + 384 >= tokens.length) break;
      }
    } else output = await encode(kind + ": " + input);
    res
      .writeHead(200, { "Content-Type": "application/json" })
      .end(JSON.stringify(output));
  } catch {
    res.writeHead(500).end();
  }
}).listen(Number(process.env.PORT || 8090), "127.0.0.1");
