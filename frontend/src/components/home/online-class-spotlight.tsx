"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, MonitorPlay, UsersRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatMnt } from "@/lib/billing-services";
import { ENROLL_STATE_LABELS, fetchOnlineClasses, type OnlineClassListItem } from "@/lib/online-class-services";
import styles from "./online-class-spotlight.module.css";

const dateParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ulaanbaatar", month: "numeric", day: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function startLabel(iso: string) {
  const parts = Object.fromEntries(dateParts.formatToParts(new Date(iso)).map(p => [p.type, p.value]));
  return `${parts.month}-р сарын ${parts.day} · ${parts.hour}:${parts.minute}`;
}

// Share only the outstanding request across simultaneous mounts.
let pending: ReturnType<typeof fetchOnlineClasses> | undefined;
function loadClasses() {
  return pending ??= fetchOnlineClasses().finally(() => { pending = undefined; });
}

export function OnlineClassSpotlight() {
  const [item, setItem] = useState<OnlineClassListItem | null>();
  const [hidden, setHidden] = useState(false);
  const banner = useRef<HTMLElement>(null);

  useEffect(() => {
    if (hidden || item === null) return;
    const header = document.querySelector("header");
    if (!header) return;
    const measure = () => banner.current?.style.setProperty("--header", header.offsetHeight + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, [hidden, item]);

  useEffect(() => {
    if (hidden) return;
    let current = true;
    let updated = 0;
    const refresh = async () => {
      if (document.hidden || Date.now() - updated < 30000) return;
      updated = Date.now();
      try {
        const classes = await loadClasses();
        if (!current) return;
        const available = classes
          .filter(c => (c.enrollState === "OPEN" || c.enrollState === "UPCOMING") &&
            Number.isFinite(Date.parse(c.classStartsAt)) && Number.isFinite(Date.parse(c.enrollStartsAt)))
          .sort((a, b) => Number(a.enrollState !== "OPEN") - Number(b.enrollState !== "OPEN")
            || Date.parse(a.classStartsAt) - Date.parse(b.classStartsAt));
        setItem(available[0] ?? null);
      } catch {
        if (current) setItem(null);
      }
    };
    void refresh();
    const interval = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      current = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [hidden]);

  if (hidden || item === null) return null;
  const open = item?.enrollState === "OPEN";
  return (
    <section ref={banner} aria-label="Онлайн анги" aria-busy={!item} className={styles.bar}>
      <div className={styles.inner}>
        {!item ? (
          <div role="status" className={styles.loading}>
            <span className="sr-only">Онлайн ангийн мэдээллийг ачаалж байна</span>
          </div>
        ) : (
          <>
            <Link className={styles.link} href={`/online/${encodeURIComponent(item.id)}`}>
              <span className={styles.icon}><MonitorPlay size={23} aria-hidden /></span>
              <span className={styles.intro}>
                <span className={styles.status}>Онлайн анги · {ENROLL_STATE_LABELS[item.enrollState]}</span>
                <strong className={styles.title}>{item.title}</strong>
              </span>
              <span className={styles.meta}>
                <span title="Улаанбаатарын цагаар">
                  <CalendarDays size={16} aria-hidden />
                  {open ? "Эхлэх" : "Элсэлт"} {startLabel(open ? item.classStartsAt : item.enrollStartsAt)}
                </span>
                {open && <span><UsersRound size={16} aria-hidden />{item.seatsLeft} сул суудал</span>}
                <b>{formatMnt(item.priceMnt)}</b>
              </span>
              <span className={styles.cta}><span>Анги үзэх</span><ArrowRight size={17} aria-hidden /></span>
            </Link>
            <button className={styles.dismiss} onClick={() => setHidden(true)} aria-label="Ангийн мэдээллийг хаах" type="button">
              <X size={18} aria-hidden />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
