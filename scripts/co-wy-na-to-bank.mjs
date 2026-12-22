// Czyta content/co-wy-na-to/*.txt, sprawdza pytania i buduje supabase/clp-bank-pytan-dane.sql.
// Format: „? pytanie”, potem „etykieta | procent | rdzeń; rdzeń”. Rdzeń pasuje do początku słowa.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const PACKS = ["sylwester", "swieta", "praca", "para", "polska", "jedzenie", "wakacje"];
const root = new URL("../", import.meta.url);

export function loadBank() {
  return PACKS.flatMap((pack) => {
    const text = readFileSync(new URL(`content/co-wy-na-to/${pack}.txt`, root), "utf8");
    return text.split(/^\? /m).slice(1).map((block, index) => {
      const [prompt, ...lines] = block.trim().split("\n");
      return {
        key: `${pack}-${String(index + 1).padStart(2, "0")}`,
        pack,
        prompt: prompt.trim(),
        answers: lines.filter((line) => line.trim()).map((line, i) => {
          const [label, percent, stems = ""] = line.split("|").map((part) => part.trim());
          return {
            key: `a${i + 1}`, label, percent: Number(percent),
            points: Number(percent), aliases: [],
            stems: stems.split(";").map((stem) => stem.trim()).filter(Boolean),
          };
        }),
      };
    });
  });
}

export function validateBank(bank) {
  const problems = [];
  const prompts = new Set();
  for (const { key, prompt, answers } of bank) {
    const bad = (text) => problems.push(`${key}: ${text} (${prompt})`);
    if (prompts.has(prompt)) bad("powtórzone pytanie");
    prompts.add(prompt);
    if (prompt.length > 90) bad("za długie pytanie");
    if (answers.length < 5 || answers.length > 8) bad(`${answers.length} odpowiedzi`);
    const sum = answers.reduce((total, a) => total + a.percent, 0);
    if (sum !== 100) bad(`suma ${sum}%`);
    answers.forEach((a, i) => {
      if (!Number.isInteger(a.percent) || a.percent < 1) bad(`zły procent: ${a.label}`);
      if (i && a.percent >= answers[i - 1].percent) bad(`procenty nie maleją: ${a.label}`);
      if (a.label.length > 48) bad(`za długa odpowiedź: ${a.label}`);
      if (!a.stems.length) bad(`brak rdzeni: ${a.label}`);
    });
    if (new Set(answers.map((a) => a.label)).size !== answers.length) bad("powtórzona odpowiedź");
    if (/ankiet|100 osób/i.test(prompt)) bad("zakazane słowo");
  }
  return problems;
}

export function bankSql(bank) {
  const q = (value) => `'${String(value).replaceAll("'", "''")}'`;
  return `-- Plik generowany: node scripts/co-wy-na-to-bank.mjs. Nie edytuj ręcznie.
-- Udziały procentowe to szacunki zaGRAj, a nie wyniki badania.
insert into app_private.clp_bank_questions(question_key,pack,prompt,answers) values
${bank.map((x) => `(${q(x.key)},${q(x.pack)},${q(x.prompt)},${q(JSON.stringify(x.answers))}::jsonb)`).join(",\n")}
on conflict(question_key) do update
  set pack=excluded.pack, prompt=excluded.prompt, answers=excluded.answers;
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const bank = loadBank();
  const problems = validateBank(bank);
  if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  writeFileSync(new URL("supabase/clp-bank-pytan-dane.sql", root), bankSql(bank));
  console.log(`OK: ${bank.length} pytań`, Object.fromEntries(PACKS.map((p) => [p, bank.filter((x) => x.pack === p).length])));
}
