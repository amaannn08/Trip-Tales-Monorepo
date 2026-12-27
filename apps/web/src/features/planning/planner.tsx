"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "../community/controls";
import { makeDay, plan, type Plan } from "./engine";
import { ReadOnly, Summary, dayDate } from "./view";
type Document = {
  plan: Plan;
  id?: string;
  version?: number;
  role?: string;
  share_id?: string;
};
function calendar(p: Plan) {
  const events = p.days.flatMap((day, i) =>
    day.map((a) => {
      const stamp = dayDate(p.start, i).replaceAll("-", "") + "T";
      const time = (s: string) => stamp + s.replace(":", "") + "00";
      return [
        "BEGIN:VEVENT",
        "UID:" + crypto.randomUUID() + "@triptales",
        "DTSTAMP:" +
          new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
          "Z",
        "DTSTART;TZID=" + p.timezone + ":" + time(a.start),
        "DTEND;TZID=" + p.timezone + ":" + time(a.end),
        "SUMMARY:" +
          a.title.replace(/[\r\n]/g, " ").replace(/([\\,;])/g, "\\$1"),
        "END:VEVENT",
      ].join("\r\n");
    }),
  );
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(
      [
        [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Trip Tales//EN",
          ...events,
          "END:VCALENDAR",
        ].join("\r\n"),
      ],
      { type: "text/calendar" },
    ),
  );
  link.download = "trip.ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function Planner({ items }: { items: Document[] }) {
  const router = useRouter();
  const [doc, setDoc] = useState<Document>(),
    [previous, setPrevious] = useState<Plan>(),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  const p = doc?.plan;
  const path = "itineraries/" + doc?.id;
  async function run(task: () => Promise<void>) {
    setBusy(true);
    setStatus("");
    try {
      await task();
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function edit(change: (next: Plan) => void) {
    if (!doc) return;
    const next = structuredClone(doc.plan);
    change(next);
    setPrevious(doc.plan);
    setDoc({ ...doc, plan: next });
    setStatus("Unsaved changes");
  }
  return (
    <div className="plan-workspace">
      <h1>My trips</h1>
      <div className="actions">
        <button
          onClick={() => {
            setDoc(undefined);
            setPrevious(undefined);
            setStatus("");
          }}
        >
          + New trip
        </button>
        {items.map((row) => (
          <button
            key={row.id}
            onClick={() =>
              run(async () => {
                setDoc(await api("itineraries/" + row.id));
                setPrevious(undefined);
              })
            }
          >
            {row.plan.destination} · {row.plan.start}
          </button>
        ))}
      </div>
      <p role="status">{busy ? "Working…" : status}</p>
      {!p || !doc ? (
        <form
          className="settings"
          onSubmit={(e) => {
            e.preventDefault();
            const values = Object.fromEntries(new FormData(e.currentTarget));
            void run(async () =>
              setDoc({
                plan: await api("itineraries/generate", "POST", {
                  ...values,
                  budget: Math.round(Number(values.budget) * 100),
                  people: Number(values.people),
                }),
              }),
            );
          }}
        >
          <div className="fields">
            <label>
              From
              <input required name="origin" />
            </label>
            <label>
              Destination
              <input required name="destination" />
            </label>
            <label>
              Departure
              <input required name="start" type="date" />
            </label>
            <label>
              Return
              <input required name="end" type="date" />
            </label>
            <label>
              Travellers
              <input
                name="people"
                type="number"
                min="1"
                required
                defaultValue="1"
              />
            </label>
            <label>
              Budget
              <input required type="number" name="budget" min="0" step="0.01" />
            </label>
            <label>
              Currency
              <select name="currency">
                {["INR", "USD", "GBP", "EUR"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Budget scope
              <select name="scope">
                <option value="person">Per person</option>
                <option value="group">Group total</option>
              </select>
            </label>
            <label>
              Pace
              <select name="pace">
                <option>Balanced</option>
                <option>Relaxed</option>
                <option>Packed</option>
              </select>
            </label>
            <label>
              Time zone
              <input name="timezone" defaultValue="Asia/Kolkata" />
            </label>
          </div>
          <label>
            Interests
            <input name="interests" placeholder="Food, heritage, hiking" />
          </label>
          <button disabled={busy} className="cta">
            Generate itinerary
          </button>
        </form>
      ) : (
        <>
          <div className="print">
            <ReadOnly value={p} />
          </div>
          <div className="actions">
            <button onClick={() => window.print()}>Print / PDF</button>
            <button onClick={() => calendar(p)}>Calendar</button>
          </div>
          {doc.role === "viewer" ? (
            <ReadOnly value={p} />
          ) : (
            <fieldset disabled={busy}>
              <Summary value={p} />
              <div className="actions">
                <button
                  className="cta"
                  onClick={() =>
                    run(async () => {
                      const valid = plan.safeParse(p);
                      if (!valid.success)
                        throw Error(valid.error.issues[0].message);
                      setDoc(
                        await api(
                          doc.id ? path : "itineraries",
                          doc.id ? "PATCH" : "POST",
                          { plan: p, version: doc.version },
                        ),
                      );
                      setStatus("Saved");
                      router.refresh();
                    })
                  }
                >
                  Save plan
                </button>
                {previous && (
                  <button
                    onClick={() => {
                      setDoc({ ...doc, plan: previous });
                      setPrevious(undefined);
                    }}
                  >
                    Undo
                  </button>
                )}
                {doc.id && (
                  <button
                    onClick={() =>
                      run(async () => {
                        const history = await api(path + "/history");
                        if (!history.length) throw Error("No previous version");
                        setPrevious(p);
                        setDoc({ ...doc, plan: history[0].plan });
                        setStatus("Previous version loaded. Save to restore.");
                      })
                    }
                  >
                    Previous version
                  </button>
                )}
                {doc.role === "owner" && (
                  <>
                    <button
                      onClick={() =>
                        run(async () =>
                          setDoc({
                            ...doc,
                            ...(await api(
                              path + "/share",
                              doc.share_id ? "DELETE" : "POST",
                            )),
                          }),
                        )
                      }
                    >
                      {doc.share_id ? "Revoke link" : "Create read-only link"}
                    </button>
                    {doc.share_id && (
                      <a href={"/shared/" + doc.share_id}>View shared trip ↗</a>
                    )}
                    <button
                      onClick={() => {
                        if (confirm("Delete this trip?"))
                          void run(async () => {
                            await api(path, "DELETE");
                            setDoc(undefined);
                            router.refresh();
                          });
                      }}
                    >
                      Delete trip
                    </button>
                  </>
                )}
              </div>
              {doc.role === "owner" && (
                <form
                  className="box fields"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = Object.fromEntries(
                      new FormData(e.currentTarget),
                    );
                    void run(async () => {
                      await api(
                        path + "/invite",
                        data.role === "remove" ? "DELETE" : "POST",
                        data,
                      );
                      setStatus("Sharing updated");
                    });
                  }}
                >
                  <input name="username" required placeholder="Username" />
                  <select name="role">
                    <option>viewer</option>
                    <option>editor</option>
                    <option>remove</option>
                  </select>
                  <button>Update access</button>
                </form>
              )}
              <details>
                <summary>Trip costs & reserve</summary>
                <label>
                  Reserve %
                  <input
                    type="number"
                    value={p.reserve}
                    onChange={(e) => edit((n) => (n.reserve = +e.target.value))}
                  />
                </label>
                {p.expenses.map((ex, i) => (
                  <div className="fields" key={i}>
                    <input
                      aria-label="Expense"
                      value={ex.label}
                      onChange={(e) =>
                        edit((n) => (n.expenses[i].label = e.target.value))
                      }
                    />
                    <input
                      aria-label="Amount"
                      type="number"
                      step=".01"
                      value={ex.amount / 100}
                      onChange={(e) =>
                        edit(
                          (n) =>
                            (n.expenses[i].amount = Math.round(
                              +e.target.value * 100,
                            )),
                        )
                      }
                    />
                    <button
                      onClick={() =>
                        edit(
                          (n) =>
                            (n.expenses[i].scope =
                              ex.scope === "person" ? "group" : "person"),
                        )
                      }
                    >
                      Per {ex.scope}
                    </button>
                    <button
                      onClick={() =>
                        edit((n) => (n.expenses[i].estimated = !ex.estimated))
                      }
                    >
                      {ex.estimated ? "Estimated" : "Paid"}
                    </button>
                    <button
                      onClick={() => edit((n) => n.expenses.splice(i, 1))}
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <button
                  onClick={() =>
                    edit((n) =>
                      n.expenses.push({
                        amount: 0,
                        label: "Travel",
                        estimated: true,
                        scope: "group",
                      }),
                    )
                  }
                >
                  Add cost
                </button>
              </details>
              {p.days.map((day, i) => (
                <div key={i} className="box">
                  <h2>
                    Day {i + 1} · {dayDate(p.start, i)}
                  </h2>
                  {day.map((a, j) => (
                    <details
                      key={j}
                      draggable={!a.locked}
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", i + ":" + j)
                      }
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const [d, k] = e.dataTransfer
                          .getData("text/plain")
                          .split(":")
                          .map(Number);
                        if (p.days[d]?.[k] && !p.days[d][k].locked && !a.locked)
                          edit((n) =>
                            n.days[i].splice(j, 0, ...n.days[d].splice(k, 1)),
                          );
                      }}
                    >
                      <summary>
                        {a.start} · {a.title}
                      </summary>
                      <button
                        onClick={() =>
                          edit((n) => (n.days[i][j].locked = !a.locked))
                        }
                      >
                        {a.locked ? "Unlock" : "Lock"}
                      </button>
                      <fieldset disabled={a.locked} className="fields">
                        {(["title", "start", "end", "notes"] as const).map(
                          (key) => (
                            <label key={key}>
                              {key}
                              <input
                                type={
                                  key === "start" || key === "end"
                                    ? "time"
                                    : "text"
                                }
                                value={a[key]}
                                onChange={(e) =>
                                  edit(
                                    (n) => (n.days[i][j][key] = e.target.value),
                                  )
                                }
                              />
                            </label>
                          ),
                        )}
                        <label>
                          Transfer minutes
                          <input
                            type="number"
                            value={a.travelMinutes}
                            onChange={(e) =>
                              edit(
                                (n) =>
                                  (n.days[i][j].travelMinutes =
                                    +e.target.value),
                              )
                            }
                          />
                        </label>
                        <button
                          onClick={() => edit((n) => n.days[i].splice(j, 1))}
                        >
                          Remove
                        </button>
                        {i > 0 && (
                          <button
                            onClick={() =>
                              edit((n) =>
                                n.days[i - 1].push(...n.days[i].splice(j, 1)),
                              )
                            }
                          >
                            Previous day
                          </button>
                        )}
                        {i + 1 < p.days.length && (
                          <button
                            onClick={() =>
                              edit((n) =>
                                n.days[i + 1].push(...n.days[i].splice(j, 1)),
                              )
                            }
                          >
                            Next day
                          </button>
                        )}
                      </fieldset>
                    </details>
                  ))}
                  <div className="actions">
                    <button
                      onClick={() =>
                        edit((n) =>
                          n.days[i].push({
                            start: "12:00",
                            end: "13:00",
                            title: "New activity",
                            notes: "",
                            locked: false,
                            travelMinutes: 0,
                          }),
                        )
                      }
                    >
                      Add stop
                    </button>
                    <button
                      onClick={() =>
                        edit((n) => {
                          const fresh = makeDay(n, i);
                          day.forEach((a, j) => {
                            if (a.locked)
                              fresh.splice(
                                Math.min(j, fresh.length),
                                j < fresh.length ? 1 : 0,
                                a,
                              );
                          });
                          n.days[i] = fresh;
                        })
                      }
                    >
                      Reset unlocked stops
                    </button>
                  </div>
                </div>
              ))}
            </fieldset>
          )}
        </>
      )}
    </div>
  );
}
