"use client";

import { useState } from "react";
import { CONTACT_EMAIL } from "@/content/company";

const INTERESTS = [
  "Calibrating a research device",
  "Adding brain features to a product",
  "Recalibrating an implant",
  "General inquiry",
];

/**
 * There is no server behind this: sending opens the visitor's email app with
 * everything filled in, addressed to us.
 */
export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const ready = name.trim() !== "" && /\S+@\S+\.\S+/.test(email);

  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!ready) return;
    const f = new FormData(e.currentTarget);
    const want = f.getAll("interest").join(", ");
    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      f.get("company") ? `Company: ${f.get("company")}` : "",
      want ? `Interested in: ${want}` : "",
      "",
      String(f.get("message") || ""),
    ]
      .filter((l, i) => l || i > 3)
      .join("\n");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Bineural: ${name}`)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form className="ask" onSubmit={send}>
      <label>
        <span className="sr">Your name</span>
        <input name="name" placeholder="Your name*" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        <span className="sr">Email</span>
        <input name="email" type="email" placeholder="Email*" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label>
        <span className="sr">Company</span>
        <input name="company" placeholder="Company" autoComplete="organization" />
      </label>
      <label>
        <span className="sr">Message</span>
        <textarea name="message" placeholder="Message" rows={4} />
      </label>
      <fieldset>
        <legend>What are you interested in?</legend>
        {INTERESTS.map((t) => (
          <label key={t} className="ask-check">
            <input className="check" type="checkbox" name="interest" value={t} />
            <span>{t}</span>
          </label>
        ))}
      </fieldset>
      <button type="submit" disabled={!ready}>
        Submit
      </button>
    </form>
  );
}
