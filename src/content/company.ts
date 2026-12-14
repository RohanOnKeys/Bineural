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
    alt: "A human brain from the side, after Sobotta's atlas of 1908, dithered",
    text: "Stimulus in; out comes the brain response predicted for this specific user, used to check every decode and to choose the most informative calibration clips.",
  },
];

/** How it works: four parts. */
export const PARTS = [
  {
    title: "A backbone shared across brains",
    text: "One model, pretrained on recordings from many people across EEG, MEG, ECoG and fMRI, has already learned what brains have in common. A new user only adds what is theirs.",
  },
  {
    title: "Any device in",
    text: "Every channel becomes a token tagged with where it sits and what kind of sensor it is. Any channel count, any layout, any sampling rate goes through the same pipeline.",
  },
  {
    title: "Targets aligned to a language model",
    text: "The decoder maps brain activity onto the internal states of a large language model, region by region. The target space is rich, fixed and shared, so a new user aligns to a map that already exists instead of learning one from scratch.",
  },
  {
    title: "A calibration loop measured in minutes",
    text: "Only a small per-user adapter is trained, in seconds to minutes. The encoder picks the clips that say the most about each person, and at decode time it scores every candidate, so decoding holds even for words never seen in calibration.",
  },
];

export const DELIVERABLES = [
  { title: "Python SDK", text: "Calibrate and decode from your own code, against your own hardware." },
  { title: "Hosted calibration API", text: "Send a calibration session, get back a decoder tuned to that user." },
  { title: "Open benchmark", text: "Accuracy against minutes of calibration, per device type, for every release." },
];

export const AUDIENCES = [
  { title: "Research labs", text: "Run decoding studies without retraining a model for every participant." },
  { title: "Wearable EEG and earbuds", text: "Ship brain-aware features that work for each customer out of the box." },
  { title: "Implant teams", text: "Shorter setup for every patient and quick recalibration as signals drift." },
];

/** Example listings. The names illustrate the shape of the SDK. */
export const EXAMPLES = [
  {
    label: "Calibrate",
    src: `import bineural

client = bineural.Client()

# Any device: describe its channels once
device = client.device("eeg-cap", channels=layout, rate=512)

# A few minutes of guided listening
session = device.record(task="listening")

# Train the small adapter for this person
decoder = client.calibrate(session, user="participant-07")`,
  },
  {
    label: "Decode",
    src: `import bineural

client = bineural.Client()
device = client.device("eeg-cap", channels=layout, rate=512)
decoder = client.decoder("participant-07")

# Brain signal in, meaning out
for window in device.stream():
    result = decoder.decode(window)

    print(result.heard)    # what the person heard
    print(result.speaker)  # who they are attending to`,
  },
  {
    label: "Encode",
    src: `# Predict how this person's brain responds to a clip
response = decoder.encode("clip-12.wav")

# Check a decode against what was recorded
score = decoder.score(result, window)

# Choose the clips that say the most about this person
clips = decoder.suggest(library, count=5)`,
  },
];
