import type { AktaNocyRules } from "@/lib/akta-nocy-rules";

export default function AktaNocyRulesCard({ rules }: { rules: AktaNocyRules }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/25 p-5 sm:p-6">
      <h3 className="text-xl font-black text-white">Zasady: {rules.title}</h3>
      <dl className="mt-3 grid gap-x-5 gap-y-2 text-sm leading-6 text-white/75 sm:grid-cols-[auto_1fr]">
        <dt className="font-black text-white">Kto gra</dt>
        <dd>{rules.who}</dd>
        <dt className="font-black text-white">Czas</dt>
        <dd>{rules.time}</dd>
        <dt className="font-black text-white">Potrzebne</dt>
        <dd>{rules.need}</dd>
      </dl>
      <ol className="mt-5 space-y-3">
        {rules.steps.map((step, index) => (
          <li key={step} className="flex gap-3 text-sm leading-6 text-white/85">
            <b className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-red-800 text-xs text-white">
              {index + 1}
            </b>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      <p className="mt-5 rounded-xl border border-emerald-300/20 bg-emerald-300/[.07] p-4 text-sm font-bold leading-6 text-emerald-50">
        {rules.win}
      </p>
    </div>
  );
}
