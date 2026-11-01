"use client";

import Link from "next/link";
import { useState } from "react";
import { projects } from "./data";

const soloProjects = new Set([
  "yuzu",
  "notespark-ai",
  "fast-pdf",
  "rekam-medis",
  "infidea-api-gateway",
  "next-router",
  "millionrobo",
]);

const tabs = ["Built Solo", "Lead + Individual Contributor", "All"] as const;

export default function ProductsPage() {
  const [selectedTab, setSelectedTab] = useState<(typeof tabs)[number]>("Built Solo");
  const visibleProjects = projects.filter((project) =>
    selectedTab === "All"
      ? true
      : selectedTab === "Built Solo"
        ? soloProjects.has(project.slug)
        : !soloProjects.has(project.slug)
  );

  return (
    <div className="max-w-3xl mx-auto flex min-h-screen items-start justify-center bg-[#B9F8FE] px-4 py-12 font-sans">
      <div className="flex w-full max-w-5xl flex-col gap-8">
        <header>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-black">
            Things I&apos;ve Built &amp; Led
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-black/80">
            Products I&apos;ve built or led as a developer, product manager, and entrepreneur. Some are running, others discontinued—all part of learning and experimenting.
          </p>
        </header>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Product categories">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={selectedTab === tab}
              onClick={() => setSelectedTab(tab)}
              className={`cursor-pointer rounded-full border-[3px] border-black px-4 py-2 text-xs font-bold transition-transform hover:-translate-y-0.5 ${
                selectedTab === tab
                  ? "bg-black text-white shadow-[4px_4px_0_0_rgba(0,0,0,1)]"
                  : "bg-white text-black"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <section className="grid gap-6 sm:grid-cols-2">
          {visibleProjects.map((project) => (
            <article
              key={project.slug}
              className={`rounded-2xl border-[3px] border-black ${project.colorClass} p-5 shadow-[6px_6px_0_0_rgba(0,0,0,1)] flex flex-col gap-4`}
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-bold text-black leading-tight">{project.title}</h2>
                <span
                  className={`shrink-0 rounded-full border-2 border-black px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${project.status === 'Running'
                      ? 'bg-[#C9F0DD] text-black'
                      : 'bg-white text-black/60'
                    }`}
                >
                  {project.status}
                </span>
              </div>

              {project.domain && (
                <a
                  href={`https://${project.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-black underline underline-offset-2 hover:text-black/70 transition-colors"
                >
                  {project.domain}
                </a>
              )}

              <p className="text-xs text-black/80 leading-relaxed">{project.description}</p>

              {(project.appStoreUrl || project.googlePlayUrl) && (
                <div className="flex w-full items-center gap-2">
                  {project.appStoreUrl && (
                    <a
                      href={project.appStoreUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-0 max-w-[135px] flex-1"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/appstore-237.svg" alt="Download on the App Store" className="block h-auto w-full" />
                    </a>
                  )}
                  {project.googlePlayUrl && (
                    <a
                      href={project.googlePlayUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block aspect-[134/40] min-w-0 max-w-[134px] flex-1 overflow-hidden rounded-md"
                    >
                      {/* Crop the image's white margins to match the App Store badge height. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/google-play-badge.png" alt="Get it on Google Play" className="h-full w-full scale-110 object-cover" />
                    </a>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {project.techStack.map((tech, idx) => (
                  <span
                    key={idx}
                    className="inline-block rounded-md border border-black/20 bg-white/60 px-2 py-0.5 text-[10px] font-medium text-black"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t-2 border-black/10">
                <div className="flex flex-col gap-0.5">
                  {project.userCount && (
                    <span className="text-[10px] font-semibold text-black/70">
                      👥 {project.userCount}
                    </span>
                  )}
                  {project.role && (
                    <span className="text-[10px] font-medium text-black/60">
                      {project.role}
                    </span>
                  )}
                </div>
                <span className="text-xs font-bold text-black/50">{project.year}</span>
              </div>
            </article>
          ))}
        </section>

        <div>
          <Link
            href="/"
            className="inline-block rounded-full border-[3px] border-black bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-black shadow-[4px_4px_0_0_rgba(0,0,0,1)] hover:-translate-y-0.5 hover:translate-x-0.5 transition-transform"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
