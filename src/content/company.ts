// Company copy in one place. Customer-facing: describe what the product does today.

export const CONTACT_EMAIL = "bineural.org@gmail.com";

/** Photographs and footage from Pexels (free for commercial use, no attribution required). */
export const MEDIA = {
  listening: { src: "/media/listening.mp4", poster: "/media/listening-poster.jpg" },
  analysis: { src: "/media/analysis.mp4", poster: "/media/analysis-poster.jpg" },
  city: { src: "/media/city.mp4", poster: "/media/city-poster.jpg" },
  headband: { src: "/media/headband.jpg", w: 1600, h: 1067, alt: "A person wearing an EEG headband with an in-ear sensor" },
  earbud: { src: "/media/earbud.jpg", w: 1600, h: 1200, alt: "A wireless earbud in a person's ear" },
  eegExam: { src: "/media/eeg-exam.jpg", w: 1600, h: 1068, alt: "An EEG recording with forehead electrodes and a handheld device" },
  session: { src: "/media/session.jpg", w: 1600, h: 1067, alt: "A person in an armchair during a neurofeedback session with a tablet" },
  profile: { src: "/media/profile.jpg", w: 1600, h: 1067, alt: "Profile of a person wearing an EEG headband" },
};

export const ONE_LINER = "Any brain device, any user: a working decoder in minutes of calibration, not hours.";

/** The three things the platform does, through one API. */
export const CAPABILITIES = [
  {
    title: "Calibrate",
    text: "A new user does two to five minutes of a guided task, such as listening to short clips. The decoder adapts to them.",
  },
  {
    title: "Decode",
    text: "Brain signal in; out comes what the person heard, the speaker they are attending to, or the intended word or command.",
  },
  {
    title: "Encode",
    text: "Stimulus in; out comes the brain response predicted for this specific user, used to check every decode and to choose the most informative calibration clips.",
  },
];

/** How it works: four parts. */
export const PARTS = [
  {
    title: "Any device in",
    text: "Every channel becomes a token tagged with where it sits and what kind of sensor it is. Any channel count, any layout, any sampling rate goes through the same pipeline.",
  },
  {
    title: "A backbone shared across brains",
    text: "One model, pretrained on recordings from many people across EEG, MEG, ECoG and fMRI, has already learned what brains have in common. A new user only adds what is theirs.",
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

export const SIGNALS = [
  { title: "EEG", text: "Caps and earbuds, from 8 channels up." },
  { title: "MEG", text: "Whole-head systems, any sensor layout." },
  { title: "ECoG", text: "Grids and strips, past a thousand electrodes." },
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
