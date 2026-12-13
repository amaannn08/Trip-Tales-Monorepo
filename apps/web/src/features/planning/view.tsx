import { type Plan, validate } from "./engine";
export function dayDate(start: string, index: number) {
  return new Date(Date.parse(start) + index * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function Summary({ value }: { value: Plan }) {
  const { issues, subtotal, total, perPerson, reserve, remaining } =
    validate(value);
  const price = (n: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: value.currency,
    }).format(n / 100);
  return (
    <div className="box">
      <h2>
        {value.origin} → {value.destination}
      </h2>
      {value.start} – {value.end} · {value.people} travellers · {value.timezone}
      <p>
        Entered costs {price(subtotal)} + reserve {price(reserve)} ={" "}
        {price(total)} · {price(perPerson)} each · Balance {price(remaining)}
      </p>
      {issues.map((issue, i) => (
        <p key={i}>{issue}</p>
      ))}
      <p>
        Draft timings and transfer allowances are estimates. Confirm routes,
        opening hours and prices before booking.
      </p>
      {value.sources.map((id, i) => (
        <a key={id} href={"/posts/" + id}>
          Experience {i + 1} ·{" "}
        </a>
      ))}
    </div>
  );
}
export function ReadOnly({ value }: { value: Plan }) {
  return (
    <>
      <Summary value={value} />
      {value.days.map((day, index) => (
        <div key={index} className="box">
          <h2>{dayDate(value.start, index)}</h2>
          {day.map((a, j) => (
            <p key={j}>
              {a.start} – {a.end} · {a.title} {a.notes}
            </p>
          ))}
        </div>
      ))}
    </>
  );
}
