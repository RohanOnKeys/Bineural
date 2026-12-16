// Company copy in one place. Customer-facing: describe what the product does today.

export const CONTACT_EMAIL = "bineural.org@gmail.com";

/** The three things the platform does, through one API. */
export const CAPABILITIES = [
  {
    title: "Calibrate",
    line: "A few minutes, then it fits you.",
    img: "/plates/banner-calibrate.webp",
    alt: "The phonautograph of 1859, the first machine to record sound, dithered",
    text: "A new user does two to five minutes of a guided task, such as listening to short clips. The decoder adapts to them.",
  },
  {
    title: "Decode",
    line: "Signal in. Words out.",
    img: "/plates/banner-decode.webp",
    alt: "Nerve cells drawn by Santiago Ramón y Cajal, dithered",
    text: "Brain signal in; out comes what the person heard, the speaker they are attending to, or the intended word or command.",
  },
  {
    title: "Encode",
    line: "Predict the response first.",
    img: "/plates/banner-encode.webp",
    alt: "A human brain from the side, printed rough, dithered",
    text: "Stimulus in; out comes the brain response predicted for this specific user, used to check every decode and to choose the most informative calibration clips.",
  },
];

/** How it works: four parts. */
export const PARTS = [
  {
    title: "Start from many brains",
    text: "Our model has learned from recordings of many people what their brains have in common. You start from there, not from zero.",
  },
  {
    title: "Use the device you have",
    text: "We describe each channel by where it sits and what it records. Earbuds, caps and implants all go through the same model.",
  },
  {
    title: "Read meaning, not just signal",
    text: "Brain activity is matched to the map of meaning inside a large language model. That map already exists, so a new person only has to be placed on it.",
  },
  {
    title: "Fit the rest in minutes",
    text: "Only a small part is trained for each person, in seconds to minutes. We choose the clips that teach it the most about them.",
  },
];

export const AUDIENCES = [
  { title: "Research labs", text: "Run decoding studies without retraining a model for every participant." },
  { title: "Wearable EEG and earbuds", text: "Ship brain-aware features that work for each customer out of the box." },
  { title: "Implant teams", text: "Shorter setup for every patient and quick recalibration as signals drift." },
];

// About's founders: the first name is set very large; the line and the bios show once they are written.
// Photos are square cut-outs in grey (scratchpad founders.py), drawn as scan lines by scan-portrait.tsx.
export const TEAM_LINE = "";
export const FOUNDERS: { first: string; name: string; role: string; bio?: string; photo: string; linkedin: string; x: string }[] = [
  { first: "Sambhab", name: "Sambhab Mishra", role: "Co-founder, CEO", bio: "Behind the neuroscience. Biology at UCL, former research intern at the Cleveland Clinic, and recipient of India's Pradhan Mantri Rashtriya Bal Puraskar.", photo: "/plates/sambhab.webp", linkedin: "https://www.linkedin.com/in/sambhab-mishra-4149431b5/", x: "https://x.com/Sambhab_Mishra" },
  { first: "Rohan", name: "Rohan Pattanayak", role: "Co-founder, CTO", bio: "Behind the models and the systems that run them. Former researcher at Louisiana State University, building AI agents for high-performance computing.", photo: "/plates/rohan.webp", linkedin: "https://www.linkedin.com/in/rohan-pattanayak-a142a1284/", x: "https://x.com/RohanOnTweets" },
];
