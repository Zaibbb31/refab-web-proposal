const ITEMS = [
  { name: "No web address", problem: "You have Instagram, a phone number and a Gmail.", fix: "A site on your own domain, set up so search engines can read it." },
  { name: "Travels by hand", problem: "People only see the PDF if you send it to them.", fix: "One link that opens on any phone and gets forwarded by people you’ve never met." },
  { name: "Can’t try it on", problem: "Layouts are on one page and colours on another.", fix: "Visitors build their own wall and send it to you." },
  { name: "Investors must dig", problem: "The stage, the patent filing and the testing plan are scattered.", fix: "One section that says what is done, what comes next and who supports you." },
];

export function Problems() {
  return (
    <section className="overflow-x-clip bg-white py-24 md:py-32">
      <div className="over wrap">
        <div className="grid items-end gap-x-16 gap-y-6 md:grid-cols-[1.25fr_1fr]">
          <h2 className="loud lg">We read your brochure and found four things to fix</h2>
          <p className="body">
            India throws away about 70.7 lakh tonnes of textiles a year. You turn some of it into walls, and hardly anyone can
            find out.
          </p>
        </div>
        <ul className="mt-16">
          {ITEMS.map((t) => (
            <li key={t.name} className="grid gap-x-16 gap-y-4 border-t-3 border-navy py-8 md:grid-cols-[1fr_1.25fr]">
              <div>
                <h3 className="text-[14.25px] font-bold leading-snug">{t.name}</h3>
                <p className="mt-1 max-w-[24em]">{t.problem}</p>
              </div>
              <p className="loud md max-w-[20em] text-green">{t.fix}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
