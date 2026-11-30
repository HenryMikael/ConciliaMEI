import fs from "node:fs";
import { parseOFX } from "./src/services/ofx.service.js";

const fileContent = fs.readFileSync("./teste.ofx", "utf8");

try {
    const transactions = await parseOFX(fileContent);

    console.log("Movimentações encontradas:");
    console.dir(transactions, { depth: null });
} catch (error) {
    console.error("Erro:", error.message);
}
