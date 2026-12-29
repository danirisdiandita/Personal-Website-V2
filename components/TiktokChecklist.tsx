"use client"

import { useStoredList } from "@/hooks/useStoredList"

interface ChecklistItem {
  id: string
  text: string
}

interface ChecklistPhase {
  title: string
  items: ChecklistItem[]
}

const phases: ChecklistPhase[] = [
  {
    title: "Phase 1 - Device Preparation",
    items: [
      { id: "p1-1", text: "Buy an iPhone or Android. Any model above iPhone 5 or running Android v5.0 works. Unused devices works best." },
      { id: "p1-2", text: "Perform a full hard reset (factory reset) of the device." },
      { id: "p1-3", text: "Do NOT insert any SIM card." },
      { id: "p1-4", text: "Turn Airplane Mode ON." },
      { id: "p1-5", text: "Connect to Wi-Fi only." },
    ],
  },
  {
    title: "Phase 2 - Apple/Google Account Setup",
    items: [
      { id: "p2-1", text: "Create a brand new Apple ID (gmail account) (or gmail/outlook etc)" },
      { id: "p2-2", text: "Log into the freshly reset iPhone using this new Apple ID." },
      { id: "p2-3", text: "Set your App Store region to the United States (or Play Store). Tip: You can use PayPal to switch the region if needed." },
    ],
  },
  {
    title: "Phase 3 - VektaVPN Setup",
    items: [
      { id: "p3-1", text: "Download the VektaVPN iOS app or on Android, WireGuard app." },
      { id: "p3-2", text: "Log in using your VektaVPN account (same email used on web)." },
      { id: "p3-3", text: "Start the VPN connection. Allow up to 10 minutes to sync your unique unshared Residential IP address." },
      { id: "p3-4", text: "Keep VektaVPN ON at all times (do not turn it off!)." },
    ],
  },
  {
    title: "Phase 4 - Device Localization",
    items: [
      { id: "p4-1", text: "Set your iPhone time zone to a U.S. city." },
      { id: "p4-2", text: "Set your device language/region to United States." },
    ],
  },
  {
    title: "Phase 5 - TikTok Account Creation",
    items: [
      { id: "p5-1", text: "Download TikTok ONLY after VPN is active." },
      { id: "p5-2", text: "Create a TikTok account using: The Apple ID signup method (or preferred mail)." },
      { id: "p5-3", text: "Ensure the VPN is ON during the entire signup process." },
    ],
  },
  {
    title: "Phase 6 - Account Warm-Up (Critical)",
    items: [
      { id: "p6-1", text: "Spend 2-3 days warming up the account." },
      { id: "p6-2", text: "DO NOT add a website link in your app yet. Wait until after the warm-up period." },
      { id: "p6-3", text: "DO NOT follow, like, or spam interactions for 2 days. You can save posts." },
      { id: "p6-4", text: "Scroll the For You Page (FYP)." },
      { id: "p6-5", text: "Watch some full videos from start to finish. Must fall here." },
      { id: "p6-6", text: "Interact naturally. Search for niche topics you want to target." },
    ],
  },
  {
    title: "Phase 7 - Posting Strategy",
    items: [
      { id: "p7-1", text: "After warm-up, begin posting content." },
      { id: "p7-2", text: "Focus on: Strong hooks, high retention videos." },
      { id: "p7-3", text: "Post consistently (daily recommended)." },
      { id: "p7-4", text: "Continue browsing and engaging in your niche." },
    ],
  },
]

const totalItems = phases.reduce((total, phase) => total + phase.items.length, 0)

export function TiktokChecklist() {
  const { items: completed, toggle } = useStoredList("tiktok-checklist")
  const percent = Math.round((completed.length / totalItems) * 100)

  return (
    <div className="checklist">
      <p className="checklist-head mono-tag">
        <span>Step-by-step checklist</span>
        <span role="status">
          {completed.length} / {totalItems} completed ({percent}%)
        </span>
      </p>
      {phases.map((phase) => {
        const [step, name] = phase.title.split(" - ")
        return (
          <section key={phase.title}>
            <p className="mono-tag signal-tag">{step}</p>
            <h3 className="heading-xs">{name}</h3>
            <ul>
              {phase.items.map((item) => {
                const done = completed.includes(item.id)
                return (
                  <li key={item.id}>
                    <label>
                      <input type="checkbox" className="check" checked={done} onChange={() => toggle(item.id)} />
                      <span className={done ? "is-done" : undefined}>{item.text}</span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
