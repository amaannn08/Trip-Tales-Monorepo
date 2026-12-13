import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
// Each topic has one hand-labelled target and three paraphrases.
const topics = [
  [
    "Gulmarg",
    "We skied over fresh powder in the frozen Himalayan valley during January.",
    "winter sports on snow",
    "बर्फ में स्कीइंग",
    "snow me skiing karni hai",
  ],
  [
    "Varkala",
    "Our yoga retreat overlooked the Arabian sea from a cliff beside the beach.",
    "coastal wellness holiday",
    "समुद्र के पास योग",
    "samundar ke paas yoga",
  ],
  [
    "Kaziranga",
    "A jeep safari took us past wild elephants and a one horned rhinoceros in tall grass.",
    "wildlife spotting",
    "जंगल में गैंडे देखना",
    "jungle safari mein rhino",
  ],
  [
    "Alleppey",
    "We slept aboard a houseboat and sailed through palm lined backwaters.",
    "overnight floating accommodation",
    "नाव पर रात बिताना",
    "boat me raat rukna",
  ],
  [
    "Bir",
    "We launched from Billing on a tandem paraglider and flew above the hills.",
    "aerial adventure",
    "पहाड़ों पर पैराग्लाइडिंग",
    "pahado me paragliding",
  ],
  [
    "Jaipur",
    "We visited royal palaces and historic forts built by Rajput kings.",
    "heritage architecture tour",
    "राजा के महल और किले",
    "raja ka mahal dekhna hai",
  ],
  [
    "Rishikesh",
    "Our raft bounced down foaming rapids on the river Ganga.",
    "whitewater adventure",
    "गंगा में राफ्टिंग",
    "ganga me rafting",
  ],
  [
    "Jaisalmer",
    "We rode camels across golden sand dunes and camped in the desert.",
    "sandy camel excursion",
    "रेगिस्तान में ऊंट की सवारी",
    "registan me camel ride",
  ],
  [
    "Agra",
    "We watched sunrise at the Taj Mahal beside its white marble mausoleum.",
    "Mughal tomb at dawn",
    "ताजमहल में सूर्योदय",
    "subah taj mahal",
  ],
  [
    "Varanasi",
    "Priests lit lamps at the evening worship ceremony on the ghats of the Ganges.",
    "riverside religious ritual",
    "घाट पर शाम की आरती",
    "ghat par shaam ki aarti",
  ],
];
const others =
  "Pune Mumbai Delhi Indore Chennai Mysuru Bengaluru Hyderabad Kochi Surat Bhopal Nagpur Patna Lucknow Guwahati Ahmedabad Shillong Ooty Kodaikanal Shimla Darjeeling Gangtok Munnar Udaipur Gwalior Amritsar Nashik Chandigarh Kolkata Madurai Puducherry Manali Jibhi Kasol Goa Kochi Coorg Hampi Kochi Leh".split(
    " ",
  );
const activities = [
  "We tried the local street food and visited a fruit market.",
  "We took the train and spent the day shopping for gifts.",
  "The art museum had wonderful paintings and a quiet cafe.",
  "A guided walk through the old town ended at a bakery.",
  "We rented bicycles and followed a trail through gardens.",
];
const fixtures = [
  ...topics,
  ...others.map((city, i) => [city, activities[i % 5]]),
];
const owner = randomUUID();
const ids = fixtures.map(() => randomUUID());
const quote = (value) => "'" + value.replaceAll("'", "''") + "'";
const vector = async (input, kind) => {
  const response = await fetch("http://127.0.0.1:8090", {
    method: "POST",
    body: JSON.stringify({ input, kind }),
  });
  if (!response.ok) throw Error("Start the local embedding service");
  return JSON.stringify(await response.json());
};
let sql =
  "begin; set local search_path=public,extensions; update posts set status='draft' where status='published'; insert into auth.users(id) values ('" +
  owner +
  "');\n";
for (const [i, [city, text]] of fixtures.entries()) {
  const v = await vector(
    city + " Weekend in " + city + " " + city + " " + text,
    "passage",
  );
  sql +=
    "insert into posts(id,author_id,title,destination,description,status,budget_per_person,start_date,travel_group) values ('" +
    ids[i] +
    "','" +
    owner +
    "'," +
    quote("Weekend in " + city) +
    "," +
    quote(city) +
    "," +
    quote(text) +
    ",'published'," +
    (3000 + i * 500) +
    ",date '2025-01-01'+" +
    (i % 12) * 30 +
    ",'" +
    (i % 2 ? "Solo" : "Family") +
    "');\n";
  sql +=
    "insert into post_embeddings values ('" +
    ids[i] +
    "',1,'multilingual-e5-small-v1',0,'" +
    v +
    "');\n";
}
for (const [i, topic] of topics.entries()) {
  for (const [lang, q] of topic.slice(2).entries()) {
    const v = await vector(q, "query");
    for (const [mode, vec] of [
      ["keyword", "null"],
      ["hybrid", quote(v)],
    ]) {
      sql +=
        "select '" +
        mode +
        "'," +
        lang +
        ",coalesce(min(n) filter(where story_id='" +
        ids[i] +
        "'),99) from find_stories(" +
        quote(JSON.stringify({ q })) +
        "," +
        vec +
        ") with ordinality as results(story_id,score,n);\n";
    }
  }
}
const output = execFileSync(
  "docker",
  [
    "exec",
    "-i",
    "supabase_db_trip-tales",
    "psql",
    "-XqtA",
    "-U",
    "postgres",
    "-v",
    "ON_ERROR_STOP=1",
  ],
  { input: sql + "rollback;", encoding: "utf8" },
);
const rows = output
  .trim()
  .split("\n")
  .map((row) => row.split("|"));
if (rows.length !== 60) throw Error("Incomplete evaluation");
for (const mode of ["keyword", "hybrid"]) {
  for (const [index, name] of [
    "English",
    "Hindi",
    "Hinglish",
    "Overall",
  ].entries()) {
    const ranks = rows
      .filter(([m, l]) => mode === m && (index === 3 || +l === index))
      .map((row) => Number(row[2]));
    if (
      mode === "hybrid" &&
      index === 3 &&
      ranks.filter((n) => n <= 5).length < 24
    )
      process.exitCode = 1;
    console.log(
      mode,
      name,
      "Recall@5",
      ranks.filter((n) => n <= 5).length / ranks.length,
      "nDCG@10",
      (
        ranks.reduce(
          (sum, n) => sum + (n <= 10 ? 1 / Math.log2(n + 1) : 0),
          0,
        ) / ranks.length
      ).toFixed(3),
    );
  }
}
