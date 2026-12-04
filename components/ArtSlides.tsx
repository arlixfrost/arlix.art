"use client";
import { phoneFullscreen } from "./fullscreen";
import { SHOW_PRICING } from "@/lib/visibility";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/components/LocaleProvider";
import type { Locale, TFn } from "@/lib/i18n";
import { PlayButton } from "@/components/PlayButton";
import Link from "next/link";
import { createPortal, flushSync } from "react-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HybridCarousel } from "@/components/HybridCarousel";
import { VideoScrubber } from "@/components/VideoScrubber";
import { SoundToggle, ExpandButton } from "@/components/SoundToggle";
import { soloAudio } from "@/components/audio";
import CurvedReel from "@/components/CurvedReel";
import { ReadMore, type More } from "@/components/ReadMore";
import { SiteFooter } from "./SiteFooter";
import { pickSrc, fallbackToOriginal, usePhone } from "./phoneMedia";
import { isPhone } from "./fullscreen";

type Video = { src: string; poster: string; title: string; horizontal?: boolean; caption?: string };
type Section = {
  reelStart?: number; // which ribbon card is shown first (default: the middle one)
  menu?: string;
  id: string;
  title: string;
  work: string;
  video?: Video;
  videos?: Video[];
  note?: string;
  text?: string;
  hybrid?: boolean;
  portrait?: boolean;
  main?: Video; // big horizontal film on top
  reel?: Video[]; // strip of works under it
  short?: string[][]; // short description next to the film: each point is a list of lines, broken by meaning
  more?: More; // long text behind "Read more"
};

// Order: Brand → Hybrid → Food & Restaurants → Animation → AI Models & UGC → Artworks (Commercials removed for now)
const EN_SECTIONS: Section[] = [
  {
    id: "brand-fashion-films",
    title: "Brand & Fashion Films",
    menu: "Brand &\nFashion Films",
    work: "Film",
    video: { src: "/art/brand-fashion-films.mp4", poster: "/art/brand-fashion-films.jpg", title: "Hervé Léger · origin film" },
    short: [
      ["The story of a brand, its founder", "or the moment it took off,", "told in the language of cinema."],
      ["Trust that a sales commercial", "does not build."],
      ["People watch it with interest", "and do not feel that something", "is being sold to them."],
      ["A film that works for years", "and is remembered as a story."],
    ],
    more: { columns: [[0], [1], [2]], chapters: [
      { h: "What can a brand film be about?", ps: [
        "A brand film can tell [how the brand began], or introduce [the founder], the person behind the name and the path that led to it. It can capture [the turning point], the moment the business took off, or show [the values] the brand stands for.",
        "[The craft] is another strong subject: how the product is made, the hands, the details. Big moments suit the format well too, such as [a new direction, a relaunch, an anniversary or the history of the house].",
      ] },
      { h: "Why would a brand need a film?", ps: [
        "A brand with its own film reads as a company with a history behind it, and that gives it [weight]. The cinematic picture [raises the status of the brand] before a single word is said.",
        "The film lets viewers look inside the company and meet the team, which builds [trust and loyalty]. People [watch it with interest], like a good series, and see it to the end more often than a sales commercial.",
        "A campaign ends with the season, while a brand film [can be used for years]. The audience [remembers the story] and does not take it as a sales pitch.",
        "[One film works in many places]: on social media, on screens in your restaurant, shop or office, at the start of a presentation or at an event.",
      ] },
      { h: "How is it made?", ps: [
        "Everything starts with [a real script written by a professional scriptwriter], with a plot built to hold attention and stay with the viewer until the very end.",
        "Characters can be [recreated from old photographs, even black and white ones], and [the same face stays consistent] from the first frame to the last.",
        "The music is either [an original score written for the film] or [licensed music cleared for commercial use], advertising included. [The sound design is original] too, every sound made for this film.",
      ] },
    ] },
  },
  {
    id: "hybrid",
    title: "Hybrid",
    work: "Hybrid work",
    hybrid: true,
    portrait: true,
    video: { src: "/art/hybrid/le-plongeoir-web.mp4", poster: "/art/hybrid/le-plongeoir.jpg", title: "Le Plongeoir · Nice · hybrid film" },
    note: "Film + process carousel (10 slides, Instagram order)",
    short: [
      ["A real location or real people,", "carried into a dreamlike world", "or joined by AI characters."],
      ["The most requested format", "in AI production today."],
      ["No shoot, no drones,", "no crew, no models,", "and the venue stays open."],
      ["A film on the level", "of global brands,", "made from a few good photos,", "even iPhone ones,", "and a strong script."],
    ],
    more: { columns: [[0, 2], [1, 3]], chapters: [
        { h: "What is a hybrid film?", ps: [
          "In a hybrid film, one part comes from [life] and the other from [imagination]. The place stays real while the characters change, or real people step into a dream world.",
          "Real footage keeps the film [believable], and AI adds scale and atmosphere that the camera alone cannot give.",
          "The film about {Le Plongeoir|https://www.instagram.com/leplongeoir/}, the famous restaurant in Nice, was made from photos taken on an [iPhone] during a visit. A lady and a dog were fully created in AI, and the result is a film people remember.",
        ] },
        { h: "Why choose a hybrid?", ps: [
          "It lets you create scenes that are [hard or extremely expensive to film].",
          "One shoot can become [several versions]: the same place in summer and in winter, by day and by night.",
          "With a traditional shoot, nobody sees the result until the very end. The film is planned around a [seasonal campaign], the date when everything has to appear on social media and in advertising. The lion's share of your budget, besides the videographer, goes to the whole team: assistants, models, hair and make-up, plus flights, hotels and transfers for everyone. If the result is unsatisfactory after a long wait, the brand is left with [no material] for the campaign, a hole in the budget and no time to redo it.",
          "A hybrid film works the other way: [you approve every stage], adjust details along the way, and the whole production is much faster.",
        ] },
        { h: "What does it save compared with a traditional shoot?", ps: [
          "A traditional production means a camera team, people hired to appear on screen, and a venue closed for the day. A hybrid film is made just from [quality photos or videos] of your space.",
          "Wherever your business is, even in [hard-to-reach locations], you can still have a film on the level of [global brands]. There is no need to convince a videographer from Milan or Paris to fly in and to cover travel expenses for the whole team and the models to get [the same result].",
        ] },
        { h: "What goes into it?", ps: [
          "A hybrid film is [real craft]. A strong story and proper direction, together with professional sound design and editing, turn it into something people want to watch.",
          "Every film includes the script, the brand's character, models and original music.",
        ] },
    ] },
  },
  {
    id: "food-restaurants",
    title: "Food & Restaurants",
    menu: "Food & Resto",
    work: "Food / restaurant piece",
    main: { src: "/art/food/cherry-v2-web.mp4", poster: "/art/food/cherry-v2.jpg", title: "Food & Restaurants film" },
    reelStart: 0,
    short: [
      ["Food video is one", "of the hardest shoots:", "it has to be filmed very fast,", "with no second chance."],
      ["There is time to film", "one splash of sauce and one cut.", "After that, the whole dish", "has to be made again."],
      ["Professional lights", "heat the room,", "so ice cream melts", "and foam goes flat."],
      ["AI keeps every dish", "at its most seductive moment", "for as long as the film needs."],
    ],
    more: { columns: [[0, 2], [1, 3]], chapters: [
      { h: "Why is food so hard to film?", ps: [
        "A dish has a [short life] on set. Under hot lights it starts to lose its shape, and every retake needs a fresh plate, so expensive ingredients are wasted before the right shot is ready, especially on video.",
        "If you film in your own restaurant, it has to [close] for at least one day and be fitted with lights and equipment.",
      ] },
      { h: "What should a food film do?", ps: [
        "A good food film makes the customer [crave] the dish and book a table immediately. Or it lets the customer feel the atmosphere of the place and [imagine being there], among beautiful people.",
      ] },
      { h: "Why do the people in the frame matter?", ps: [
        "Many restaurants show only the food, or save on models and film friends or random guests. Yet people who are not camera-ready give a premium place a [provincial look], need careful direction on set and must sign a [model release]. Professional models, on the other hand, [inflate the budget], because the whole team comes with them: stylists, make-up artists and clothing hire.",
      ] },
      { h: "What does AI change?", ps: [
        "AI allows you to show every dish at its most [seductive]: crispy, juicy and irresistible, for as long as the film needs.",
        "AI models are created for the style of your brand, the mood, the format and the [atmosphere] of your restaurant. The same models stay throughout the film, so it feels whole and consistent.",
        "Your kitchen keeps working, the restaurant stays open, and no ingredients are wasted.",
        "An AI or hybrid film can be created from just [quality photos or videos] of your restaurant and dishes, even in [hard-to-reach locations].",
      ] },
    ] },
    reel: [
      { src: "/art/food/restaurant-01.mp4", poster: "/art/food/restaurant-01.jpg", title: "Arlix Catering", horizontal: true },
      { src: "/art/food/redhead-cake.mp4", poster: "/art/food/redhead-cake.jpg", title: "Redhead · cake", horizontal: true },
      { src: "/art/food/marquis-homard-lobster-vertical-web.mp4", poster: "/art/food/marquis-homard-lobster-vertical.jpg", title: "Marquis Homard · lobster" },
      { src: "/art/food/arlix-menu-tartare.mp4", poster: "/art/food/arlix-menu-tartare.jpg", title: "Arlix · menu · tartare" },
      { src: "/art/food/rupert-01-petrus.mp4", poster: "/art/food/rupert-01-petrus.jpg", title: "Rupert · Petrus" },
      { src: "/art/food/hostess-01-best.mp4", poster: "/art/food/hostess-01-best.jpg", title: "Hostess" },
      { src: "/art/food/cupid-barman-01-best.mp4", poster: "/art/food/cupid-barman-01-best.jpg", title: "Angel · waiter" },
      { src: "/art/food/croissants-01.mp4", poster: "/art/food/croissants-01.jpg", title: "Croissants" },
    ],
  },
  {
    id: "ai-models-ugc",
    title: "AI Models & UGC",
    menu: "AI Models",
    work: "AI model / UGC piece",
    main: { src: "/art/ai-models/keira-fashion-web.mp4", poster: "/art/ai-models/keira-fashion-mirror.jpg", title: "Keira · fashion film" },
    reel: [
      { src: "/art/ai-models/arlix-macarons-web.mp4", poster: "/art/ai-models/arlix-macarons.jpg", title: "Arlix Pâtisserie · macarons", horizontal: true },
      { src: "/art/ai-models/pumpkin-court-web.mp4", poster: "/art/ai-models/pumpkin-court.jpg", title: "AI model · pumpkin on the court", horizontal: true },
    ],
    short: [
      ["A face that belongs", "only to your brand", "and appears nowhere else."],
      ["One model for every format:", "an influencer chatting", "from her kitchen,", "a runway show", "or an ad campaign."],
      ["Speaks any language", "and matches", "the beauty standards", "of each market."],
      ["Collections can be tested", "before production", "and ads tried", "on different models", "and body types."],
    ],
    more: { columns: [[0, 2], [1, 3]], chapters: [
      { h: "Why give a brand its own AI face?", ps: [
        "A human model works with several brands at the same time. Today she wears your exclusive jewellery, tomorrow the same face is on a billboard for a budget supermarket. People notice, and the [premium value] of your product drops. An AI model belongs [only to you]: she never quits, never works for anyone else and keeps the same face in every campaign, with no casting, booking calendars or usage rights to renew.",
      ] },
      { h: "What can one model do?", ps: [
        "The same model can appear as an influencer chatting from her kitchen, walk a [runway show] or star in an ad campaign. Each look is created in AI, which saves the budget usually spent on stylists, hair and make-up. Your audience sees [one familiar face] in every format, so the brand is easier to remember.",
      ] },
      { h: "How does it work on international markets?", ps: [
        "If you work on international markets or in several countries, beauty standards differ from one to another: a look that works in Scandinavia often does not work in Eastern Europe or Latin America. For each market, a character can be created that feels close to your customers and [speaks their language]. One piece can also be shown in different looks, and the same ad can be tested on [different models and body types].",
      ] },
      { h: "Why is it faster and the result more controlled?", ps: [
        "Like a sample collection shown to buyers, pieces can be shown on models [before production], so only the ones in demand go into full production. Mistakes are fixed and new pieces are added without a reshoot. A trend or a news story can be caught [while it is still fresh]. You [approve every stage], with changes within reason made along the way. The result stays under control and arrives much sooner than from a videographer.",
      ] },
    ] },
  },
  {
    id: "animation",
    title: "Cartoons",
    menu: "Cartoons",
    work: "Animation",
    // Amber City big on top; the ribbon below: vertical cartoons in different styles, shown from the first one
    reelStart: 0,
    main: { src: "/art/amber-city/ep1-oskar.mp4", poster: "/art/amber-city/ep1-oskar.jpg", title: "Amber City · Ep 1 · Oskar" },
    reel: [
      { src: "/art/cartoons/christmas-party.mp4", poster: "/art/cartoons/christmas-party.jpg", title: "Cartoon · Christmas party" },
      { src: "/art/cartoons/christmas-dinner.mp4", poster: "/art/cartoons/christmas-dinner.jpg", title: "Cartoon · Christmas dinner" },
      { src: "/art/cartoons/painting-ornaments.mp4", poster: "/art/cartoons/painting-ornaments.jpg", title: "Cartoon · Painting the ornaments" },
      { src: "/art/cartoons/decorating-the-tree.mp4", poster: "/art/cartoons/decorating-the-tree.jpg", title: "Cartoon · Decorating the tree" },
      { src: "/art/cartoons/new-year-fireworks.mp4", poster: "/art/cartoons/new-year-fireworks.jpg", title: "Cartoon · New Year fireworks" },
    ],
    short: [
      ["A cartoon or a mascot", "created especially", "for your brand."],
      ["A story written", "with local humour", "and mentality,", "so it reaches", "the viewer's heart."],
      ["A recognisable character", "that grows into a series."],
      ["Animals sell any product", "in any market.", "An AI pet does exactly", "what the scene needs,", "and no real animal", "goes through the stress", "of a shoot."],
    ],
    more: { columns: [[0, 2], [1]], chapters: [
      { h: "Why does a brand need its own character?", ps: [
        "AI cartoons are more than the bananas and strawberries everyone is tired of. A character created for a brand is one of its [strongest assets]. A {study by Ipsos|https://www.ipsos.com/en-ph/power-you-why-distinctive-brand-assets-are-driving-force-creative-effectiveness}, one of the world's largest market research companies, covered more than 2,000 video ads and found that characters appear [six times more often] in high-performing ads. {Research by System1|https://www.smartbrief.com/original/report-brand-characters-beat-celebrities-in-super-bowl-ads}, which measures how audiences feel about ads, looked at Super Bowl commercials and found that brand characters [beat celebrities] on appeal, brand recognition and sales impact.",
      ] },
      { h: "How is the character made for your market?", ps: [
        "The cartoon character is created for your brand and your audience, with the mentality, culture, traditions and folk tales of your market in mind. [Storytelling is extremely important.] When the character is clearly written, with local humour and sometimes slang, it goes straight to the [viewer's heart].",
      ] },
      { h: "How does a character become a series?", ps: [
        "A recognisable character keeps people coming back for the [next episode]. It could be a bartender with an unusual look who tells stories about the guests, or a witty chef who fillets fish like a virtuoso and takes playful jabs at the competitors. Over time, the character becomes the [brand's own voice] on social media.",
      ] },
    ] },
  },
  {
    id: "artworks",
    title: "Artworks",
    menu: "Artworks",
    work: "Artwork",
    // Taormina (final art) big on top; the ribbon below: Paris with the Pomeranian and the girl with the cat (moved back from Cartoons)
    main: { src: "/art/artworks/taormina.mp4", poster: "/art/artworks/taormina.jpg", title: "Taormina · Sicily" },
    reel: [
      { src: "/art/artworks/pomeranian-boat.mp4", poster: "/art/artworks/pomeranian-boat.jpg", title: "Pomeranian · boat" },
      { src: "/art/social/paris-red-suit-web.mp4", poster: "/art/social/paris-red-suit.jpg", title: "Paris · red suit · Pomeranian" },
      { src: "/art/artworks/scandinavian-serenity.mp4", poster: "/art/artworks/scandinavian-serenity.jpg", title: "Scandinavian Serenity" },
      { src: "/art/commercials/lingerie-model-web.mp4", poster: "/art/commercials/lingerie-model.jpg", title: "Lingerie · model + cat" },
      { src: "/art/commercials/lingerie-mannequin-web.mp4", poster: "/art/commercials/lingerie-mannequin.jpg", title: "Lingerie · mannequin" },
    ],
  },
];

// Curved ribbon of works (same as the home carousel, cards keep their own shape). A tap opens the work in the in-page player
// (on phones: black, edge to edge); it plays straight away like the films that autoplay.
// Sound choice is shared by every ribbon player on the page, like Instagram: once a visitor turns the sound on,
// every next work opens with sound; with sound off they all open silent.
let reelSoundOn = true; // the framed player opens with sound; muting it there keeps it muted for the visit

// lead: the big film above the ribbon. Opening it starts the same player, and the arrows go on through the ribbon works.
function Reel({ items: ribbon, heightCss, lead, opener, start, leadBox }: { items: Video[]; heightCss?: string; lead?: Video; opener?: React.MutableRefObject<(() => void) | null>; start?: number; leadBox?: React.RefObject<HTMLDivElement | null> }) {
  const [cap, setCap] = useState(false);
  const items = lead ? [{ ...lead, horizontal: true }, ...ribbon] : ribbon;
  const shift = lead ? 1 : 0;
  const [open, setOpen] = useState<number | null>(null);
  const [muted, setMuted] = useState(true);
  const lb = useRef<HTMLVideoElement>(null);
  const kick = useRef<number | undefined>(undefined);
  const pausedByPlayer = useRef<Set<HTMLVideoElement>>(new Set());
  // The section's main film opens full screen as the SAME video that already plays on the page:
  // nothing new is downloaded, and it always starts from the beginning. Arrows then go on through the ribbon.
  const [leadOn, setLeadOn] = useState(false);
  const leadVid = useRef<HTMLVideoElement | null>(null);
  const lifted = useRef<Array<[HTMLElement, string, string]>>([]);
  const leadEnter = (): boolean => {
    const film = leadBox?.current?.querySelector<HTMLElement>(".main-film");
    const vid = film?.querySelector<HTMLVideoElement>("video");
    if (!film || !vid || !vid.currentSrc) return false;
    let a = film.parentElement;
    while (a && a !== document.body) {
      const cs = getComputedStyle(a);
      if (cs.transform !== "none" || cs.willChange.includes("transform") || cs.filter !== "none") {
        lifted.current.push([a, a.style.transform, a.style.willChange]);
        a.style.transform = "none"; a.style.willChange = "auto";
      }
      a = a.parentElement;
    }
    film.classList.add("film-full");
    vid.currentTime = 0;
    vid.muted = !reelSoundOn; if (reelSoundOn) soloAudio(vid);
    vid.play().catch(() => { vid.muted = true; setMuted(true); vid.play().catch(() => {}); });
    leadVid.current = vid;
    return true;
  };
  const leadExit = () => {
    leadBox?.current?.querySelector<HTMLElement>(".main-film")?.classList.remove("film-full");
    lifted.current.forEach(([el, t, w]) => { el.style.transform = t; el.style.willChange = w; });
    lifted.current = [];
    if (leadVid.current) leadVid.current.muted = true;
    leadVid.current = null;
    setLeadOn(false);
  };
  // When the player closes, the videos it paused play on again.
  useEffect(() => {
    if (open !== null) return;
    if (leadVid.current) leadExit();
    pausedByPlayer.current.forEach((x) => { x.muted = true; x.play().catch(() => {}); });
    pausedByPlayer.current.clear();
  }, [open]);
  const [loading, setLoading] = useState(false);
  // Phones: every work opens in the phone's own full screen player (no Safari bars, its own seek bar at the bottom),
  // always from the beginning. The section's main film goes full screen as the same video that plays on the page;
  // a ribbon work plays in a hidden video without playsinline, which iPhone always shows in its own full screen player.
  const nat = useRef<HTMLVideoElement>(null);
  const [natOn, setNatOn] = useState(false);
  const natEnd = useRef<() => void>(() => {});
  const natPaused = useRef<Set<HTMLVideoElement>>(new Set());
  const resumePage = () => { natPaused.current.forEach((x) => { x.muted = true; x.play().catch(() => {}); }); natPaused.current.clear(); };
  const pausePage = (keep: HTMLVideoElement) => document.querySelectorAll("video").forEach((x) => { if (x !== keep && !x.paused) { x.pause(); natPaused.current.add(x); } });
  const openNative = (i: number): boolean => {
    // Phones now use the site's own player (with arrows, close at the top right, sound and the seek bar at the bottom),
    // chosen by her on 2026-12-04. Set PHONE_OWN_PLAYER to true to go back to the iPhone's own full screen player.
    if (!PHONE_OWN_PLAYER || !isPhone()) return false;
    if (lead && i === 0) {
      const vid = leadBox?.current?.querySelector<HTMLVideoElement>(".main-film video") ?? null;
      if (!vid || !vid.currentSrc) return false;
      pausePage(vid);
      const done = () => { vid.muted = true; resumePage(); vid.play().catch(() => {}); vid.removeEventListener("webkitendfullscreen", done); };
      vid.addEventListener("webkitendfullscreen", done);
      if (phoneFullscreen(vid)) return true;
      vid.removeEventListener("webkitendfullscreen", done); resumePage(); return false;
    }
    const el = nat.current; if (!el) return false;
    pausePage(el);
    setNatOn(true); // shown over the whole page at once, so the video is never hidden while it plays
    el.src = pickSrc(items[i].src, true);
    el.currentTime = 0;
    el.muted = false; soloAudio(el);
    const anyEl = el as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    // then ask the phone for its own full screen player (iPhone allows it once the video is playing from the tap)
    const full = () => {
      try {
        if (typeof anyEl.webkitEnterFullscreen === "function") anyEl.webkitEnterFullscreen();
        else if (typeof el.requestFullscreen === "function") el.requestFullscreen().catch(() => {});
      } catch { /* the page-wide view stays */ }
    };
    el.play().then(full).catch(() => { el.muted = true; el.play().then(full).catch(() => {}); });
    return true;
  };
  useEffect(() => {
    const el = nat.current; if (!el) return;
    const end = () => { el.pause(); el.removeAttribute("src"); el.load(); resumePage(); setNatOn(false); };
    natEnd.current = end;
    const onFs = () => { if (!document.fullscreenElement) end(); };
    el.addEventListener("webkitendfullscreen", end);
    document.addEventListener("fullscreenchange", onFs);
    return () => { el.removeEventListener("webkitendfullscreen", end); document.removeEventListener("fullscreenchange", onFs); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Opens work i and starts it inside the same tap (iPhone only allows sound when play starts inside the tap).
  const go = (i: number) => {
    if (open === null && openNative(i)) return;
    if (leadVid.current && !(lead && i === 0)) leadExit();
    if (lead && i === 0 && (leadVid.current || leadEnter())) {
      flushSync(() => { setMuted(!reelSoundOn); setOpen(0); setLeadOn(true); setLoading(false); });
      lb.current?.pause();
      document.querySelectorAll("video").forEach((x) => { if (x !== leadVid.current && x !== lb.current && !x.paused) { x.pause(); pausedByPlayer.current.add(x); } });
      return;
    }
    flushSync(() => { setMuted(!reelSoundOn); setOpen(i); setLoading(true); });
    const el = lb.current; if (!el) return;
    // Give the player the whole connection: every other video on the page pauses while it is open.
    document.querySelectorAll("video").forEach((x) => { if (x !== el && !x.paused) { x.pause(); pausedByPlayer.current.add(x); } });
    const want = pickSrc(items[i].src, isPhone());
    if (!el.src.endsWith(want)) el.src = want;
    el.currentTime = 0; el.muted = !reelSoundOn;
    if (reelSoundOn) soloAudio(el);
    el.play().catch(() => { el.muted = true; setMuted(true); el.play().catch(() => {}); });
    // Safety net: if the phone has not started the video after 2 seconds, load it again and restart.
    window.clearTimeout(kick.current);
    // Safety net: if the phone has not started the video, ask it to play again. The download is never restarted
    // (restarting threw away what was already loaded and made slow connections wait twice as long);
    // only a video that failed to load at all is loaded again.
    kick.current = window.setTimeout(() => {
      const e2 = lb.current; if (!e2 || e2.currentTime > 0.05) return;
      if (e2.error) e2.load();
      e2.play().catch(() => { e2.muted = true; setMuted(true); e2.play().catch(() => {}); });
    }, 2500);
  };
  const step = (d: number) => { if (open !== null) go((open + d + items.length) % items.length); };
  if (opener) opener.current = () => go(0);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = open !== null ? items[open] : null;
  useEffect(() => { setCap(false); }, [open]);
  const lbW = v?.horizontal ? "min(90vw, calc(90svh * 16 / 9))" : "min(90vw, calc(90svh * 9 / 16))";
  // On a phone (upright or turned) the player takes the whole screen; the video sits inside it without cropping.
  const phoneLb = typeof window !== "undefined" && isPhone();
  const phoneSide = phoneLb && window.innerWidth > window.innerHeight; // phone turned sideways: controls go under the video
  const toggle = () => { const el = lb.current; if (!el) return; el.muted = !el.muted; setMuted(el.muted); reelSoundOn = !el.muted; if (!el.muted) soloAudio(el); };
  // Swipe left = next work, swipe right = previous. The player takes the finger itself (touch-action: none),
  // so the phone never turns the swipe into its own gesture; the last finger position counts even if the touch is cancelled.
  const swipe = useRef<{ x: number; y: number; lx: number; ly: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { const t = e.touches[0]; swipe.current = { x: t.clientX, y: t.clientY, lx: t.clientX, ly: t.clientY }; };
  const onTouchMove = (e: React.TouchEvent) => { const t = e.touches[0]; if (swipe.current && t) { swipe.current.lx = t.clientX; swipe.current.ly = t.clientY; } };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s0 = swipe.current; swipe.current = null; if (!s0 || items.length < 2) return;
    const t = e.changedTouches[0]; const x = t ? t.clientX : s0.lx; const y = t ? t.clientY : s0.ly;
    const dx = x - s0.x; const dy = y - s0.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { e.preventDefault(); step(dx < 0 ? 1 : -1); }
  };
  return (
    <>
      <CurvedReel items={ribbon} onOpen={(i: number) => go(i + shift)} heightCss={heightCss} start={start} />
      {/* Phone player for ribbon works: no playsInline on purpose, so iPhone opens it in its own full screen player.
          While it plays it also covers the whole page, with a close button, in case the phone keeps it in the page. */}
      <video ref={nat} preload="none" aria-hidden={!natOn} tabIndex={-1} controls={natOn}
        className={natOn ? "fixed inset-0 z-[1000] h-[100dvh] w-screen bg-black object-contain" : "fixed -left-[9999px] top-0 h-px w-px opacity-0 pointer-events-none"} />
      {natOn && (
        <button onClick={() => natEnd.current()} aria-label="Close" className="fixed right-3 top-[calc(12px+env(safe-area-inset-top))] z-[1001] h-11 w-11 rounded-full bg-black/60 border border-white/30 text-[#F2EDE6] text-lg flex items-center justify-center">✕</button>
      )}
      {v && typeof document !== "undefined" && createPortal(
        <div role="dialog" aria-modal="true" aria-label={v.title} onClick={() => { if (!leadOn) setOpen(null); }} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd} style={{ touchAction: "none" }} className={`fixed inset-0 z-[1000] flex items-center justify-center p-4 max-md:p-0 ${phoneLb ? "!p-0" : ""} ${leadOn ? "bg-transparent" : "bg-black/85 max-md:bg-black backdrop-blur-sm"}`}>
          {leadOn && (<>
            <SoundToggle muted={muted} onClick={() => { const el = leadVid.current; if (!el) return; el.muted = !el.muted; setMuted(el.muted); reelSoundOn = !el.muted; if (!el.muted) soloAudio(el); }} className="!fixed right-3 bottom-[calc(12px+env(safe-area-inset-bottom))]" />
            {/* Seek bar over the big film, always on screen: back to the start or to any frame */}
            <VideoScrubber video={leadVid} always pillClassName="!fixed !right-14 !bottom-[calc(14px+env(safe-area-inset-bottom))] !h-9 !w-9" className={phoneSide ? "!fixed !left-3 !right-28 !bottom-[calc(8px+env(safe-area-inset-bottom))] !z-[1001]" : "!fixed !inset-x-4 md:!inset-x-24 !bottom-[calc(60px+env(safe-area-inset-bottom))] !z-[1001]"} />
            <button onClick={(e) => { e.stopPropagation(); setOpen(null); }} aria-label="Close" className="fixed right-3 top-[calc(12px+env(safe-area-inset-top))] z-10 h-9 w-9 rounded-full bg-black/60 text-white text-xl leading-none border border-white/20 hover:bg-black/80">×</button>
          </>)}
          <div onClick={(e) => e.stopPropagation()} className={`relative ${leadOn ? "hidden" : ""} ${phoneLb ? "!border-0 !rounded-none !shadow-none" : v.horizontal ? "aspect-video" : "aspect-[9/16]"} bg-black border border-white/15 rounded-xl overflow-hidden shadow-2xl max-md:border-0 max-md:rounded-none max-md:shadow-none`} style={phoneLb ? { width: "100vw", height: "100dvh" } : { width: lbW }}>
            <video ref={lb} src={leadOn ? undefined : pickSrc(v.src, isPhone())} onError={fallbackToOriginal} poster={v.poster} loop playsInline autoPlay={!leadOn} muted={muted} className="absolute inset-0 h-full w-full object-contain" style={phoneSide ? { touchAction: "none", height: "calc(100% - 52px)" } : { touchAction: "none" }}
              onPlaying={() => setLoading(false)} onWaiting={() => setLoading(true)}
              onTimeUpdate={(e) => { const el = e.currentTarget; if (v.caption && el.duration) setCap(el.currentTime >= el.duration / 2); }} />
            {/* Caption that floats in at the middle of the video (e.g. "AI Sommelier") */}
            {v.caption && (
              <div aria-hidden={!cap} className={`pointer-events-none absolute inset-x-0 bottom-16 md:bottom-20 flex justify-center transition-all duration-1000 ease-out ${cap ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                <span className="font-display italic text-[28px] md:text-[40px] leading-none text-[#F2EDE6] px-6 py-3 bg-black/35 backdrop-blur-[2px] [text-shadow:0_2px_18px_rgba(0,0,0,0.6)]">{v.caption}</span>
              </div>
            )}
            {loading && <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -ml-5 -mt-5 h-10 w-10 rounded-full border-2 border-white/25 border-t-[#C9A962] animate-spin" />}
            <SoundToggle muted={muted} onClick={toggle} className="right-2 bottom-2" />
            <VideoScrubber video={lb} pillClassName="!right-11" always className={phoneSide ? "!bottom-2 !left-3 !right-24" : ""} />
            <button onClick={() => setOpen(null)} aria-label="Close" className="absolute right-3 top-3 h-9 w-9 rounded-full bg-black/60 text-white text-xl leading-none border border-white/20 hover:bg-black/80">×</button>
          </div>
          {/* Previous / next work without closing the player (ring: after the last comes the first) */}
          {items.length > 1 && (<>
            <button onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label="Previous work"
              className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-10 h-11 w-11 flex items-center justify-center bg-black/60 border border-[rgba(242,237,230,0.6)] text-[#F2EDE6] text-lg hover:text-[#C9A962] hover:border-[#C9A962] transition">←</button>
            <button onClick={(e) => { e.stopPropagation(); step(1); }} aria-label="Next work"
              className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-10 h-11 w-11 flex items-center justify-center bg-black/60 border border-[rgba(242,237,230,0.6)] text-[#F2EDE6] text-lg hover:text-[#C9A962] hover:border-[#C9A962] transition">→</button>
          </>)}
        </div>, document.body)}
    </>
  );
}

const EN_TAORMINA: Video = { src: "/art/artworks/taormina.mp4", poster: "/art/artworks/taormina.jpg", title: "Taormina · Sicily" };

// Muted autoplay driven by section visibility. iOS Safari only autoplays when the element is
// muted + playsInline, and React does not emit the `muted` attribute in static HTML, so we set
// the property imperatively before calling play().
// - auto=true: plays muted while its section is active, pauses when the section is left.
// - auto=false: stays paused until the user taps the play button (or opens the lightbox).
// A round play button appears on any video that stays paused, so autoplay blocked by the phone never leaves a frozen frame.
const PHONE_OWN_PLAYER = false; // false: phones open works in the site's player with arrows; true: the iPhone's own player

export function WorkVideo({ v, className = "", aspect = "video", active = false, auto = true, near = true, thumb = false, onOpen }: { v: Video; className?: string; aspect?: "video" | "portrait"; active?: boolean; auto?: boolean; near?: boolean; thumb?: boolean; onOpen?: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  // Load the file only once its section is on screen or next to it; until then the first frame (poster) shows.
  const [load, setLoad] = useState(near);
  const phone = usePhone();
  useEffect(() => { if (near) setLoad(true); }, [near]);
  const [muted, setMuted] = useState(true);
  const activeRef = useRef(active);
  activeRef.current = active;

  const safePlay = (el: HTMLVideoElement) => {
    el.play().catch(() => {
      // Unmuted playback was blocked (no user gesture): fall back to muted.
      el.muted = true; setMuted(true);
      el.play().catch(() => {});
    });
  };

  useEffect(() => {
    const el = ref.current; if (!el) return;
    el.muted = true; el.defaultMuted = true;
  }, []);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (active && auto) safePlay(el);
    else if (!active) el.pause();
  }, [active, auto]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const sync = () => setMuted(el.muted);
    el.addEventListener("volumechange", sync);
    return () => el.removeEventListener("volumechange", sync);
  }, []);
  const toggle = () => {
    const el = ref.current; if (!el) return;
    el.muted = !el.muted; setMuted(el.muted);
    if (!el.muted) soloAudio(el);
    if (el.paused) safePlay(el);
  };
  const [open, setOpen] = useState(false);
  const lb = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const src = ref.current; const el = lb.current;
    if (src && el) { el.currentTime = 0; el.muted = false; setMuted(false); soloAudio(el); el.play().catch(() => { el.muted = true; setMuted(true); el.play().catch(() => {}); }); src.pause(); }
    return () => {
      window.removeEventListener("keydown", onKey); document.body.style.overflow = prev;
      // Resume inline playback only if the section is still on screen.
      const s2 = ref.current; if (s2) { s2.muted = true; setMuted(true); if (activeRef.current) s2.play().catch(() => {}); }
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleLb = () => { const el = lb.current; if (!el) return; el.muted = !el.muted; setMuted(el.muted); if (!el.muted) soloAudio(el); };
  const box = aspect === "portrait" ? "aspect-[9/16]" : "aspect-video";
  const lbW = aspect === "portrait" ? "min(90vw, calc(90svh * 9 / 16))" : "min(90vw, calc(90svh * 16 / 9))";
  return (
    <div className={`relative bg-black overflow-hidden ${box} w-full ${className}`}>
      {thumb ? (
        // Strip card: only the still frame and a small play mark; the video loads only in the framed player.
        <button type="button" onClick={() => setOpen(true)} aria-label={`Play ${v.title}`} className="absolute inset-0 h-full w-full cursor-zoom-in group">
          {load ? <img src={v.poster} alt="" draggable={false} className="h-full w-full object-cover" /> : null}
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/55 border border-white/30 text-[#F2EDE6] text-xs flex items-center justify-center backdrop-blur-sm group-hover:border-[#C9A962] group-hover:text-[#C9A962] transition-colors">▶</span>
        </button>
      ) : (<>
      <video ref={ref} src={load && phone !== null ? pickSrc(v.src, phone) : undefined} onError={fallbackToOriginal} poster={load ? v.poster : undefined} muted loop playsInline preload={!load ? "none" : active ? "auto" : "metadata"} onClick={() => { if (onOpen) onOpen(); else if (!phoneFullscreen(ref.current)) setOpen(true); }} className="absolute inset-0 h-full w-full object-contain cursor-zoom-in" aria-label={`${v.title} (click to enlarge)`} />
      <PlayButton video={ref} label={`Play ${v.title}`} />
      <SoundToggle muted={muted} onClick={(e) => { e.stopPropagation(); toggle(); }} className="right-2 bottom-2" />
      <ExpandButton onClick={(e) => { e.stopPropagation(); if (onOpen) onOpen(); else if (!phoneFullscreen(ref.current)) setOpen(true); }} className="right-11 bottom-2" />
      {/* On the page: only the pause button; the seek bar lives only in the full screen player */}
      <VideoScrubber video={ref} noBar />
      </>)}
      {open && typeof document !== "undefined" && createPortal(
        <div role="dialog" aria-modal="true" aria-label={v.title} onClick={() => setOpen(false)} className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/85 max-md:bg-black backdrop-blur-sm p-4 max-md:p-0">
          <div onClick={(e) => e.stopPropagation()} className={`relative ${box} bg-black border border-white/15 rounded-xl overflow-hidden shadow-2xl max-md:border-0 max-md:rounded-none max-md:shadow-none`} style={{ width: lbW }}>
            <video ref={lb} src={pickSrc(v.src, !!phone)} onError={fallbackToOriginal} poster={v.poster} loop playsInline autoPlay muted={muted} className="absolute inset-0 h-full w-full object-contain" />
            <SoundToggle muted={muted} onClick={toggleLb} className="right-2 bottom-2" />
            <VideoScrubber video={lb} pillClassName="!right-11" always />
            <button onClick={() => setOpen(false)} aria-label="Close" className="absolute right-3 top-3 h-9 w-9 rounded-full bg-black/60 text-white text-xl leading-none border border-white/20 hover:bg-black/80">×</button>
          </div>
        </div>, document.body)}
    </div>
  );
}

// Big film with the ribbon of works under it. Opening the big film starts the ribbon player on it,
// so the arrows (and a swipe on the phone) go straight on to the other works of the section.
function MainReel({ main, reel, on, near, start }: { main: Video; reel: Video[]; on: boolean; near: boolean; start?: number }) {
  const opener = useRef<(() => void) | null>(null);
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} className="main-reel min-h-0 min-w-0 flex flex-col gap-3 md:h-full">
      <WorkVideo v={main} active={on} near={near} className="main-film shrink-0" onOpen={() => opener.current?.()} />
      <div className="main-reel-ribbon h-[230px] md:h-auto md:flex-1 md:min-h-[200px]">
        <Reel items={reel} lead={main} opener={opener} heightCss="100%" start={start} leadBox={box} />
      </div>
    </div>
  );
}

const ART_KEYS: Record<string, string> = {
  "brand-fashion-films": "brandFashionFilms",
  hybrid: "hybrid",
  "food-restaurants": "foodRestaurants",
  "ai-models-ugc": "aiModelsUgc",
  animation: "cartoonsAiPets",
  artworks: "artworks",
};

function localizeArt(source: Section[], locale: Locale, t: TFn): Section[] {
  if (locale === "en") return source;
  return source.map((sec) => {
    const k = ART_KEYS[sec.id];
    const pre = `art.${k}`;
    const titleOf = (v: Video, key: string): Video => ({ ...v, title: t(key) });
    const reelKey = (i: number) => (k === "foodRestaurants" ? `${pre}.works.reel${i}` : `${pre}.reel${i}`);
    const mainKey = k === "foodRestaurants" ? `${pre}.works.main` : `${pre}.workTitle`;
    return {
      ...sec,
      title: t(`${pre}.title`),
      menu: sec.menu !== undefined ? t(`${pre}.menu`) : sec.menu,
      video: sec.video ? titleOf(sec.video, `${pre}.workTitle`) : sec.video,
      main: sec.main ? titleOf(sec.main, mainKey) : sec.main,
      reel: sec.reel ? sec.reel.map((v, i) => titleOf(v, reelKey(i))) : sec.reel,
      short: sec.short ? sec.short.map((_, i) => [t(`${pre}.short.${i}`)]) : sec.short,
      more: sec.more
        ? {
            ...sec.more,
            chapters: sec.more.chapters.map((ch, i) => ({
              h: t(`${pre}.more.${i}.h`),
              ps: ch.ps.map((_, j) => t(`${pre}.more.${i}.ps.${j}`)),
            })),
          }
        : sec.more,
    };
  });
}

const ENTER = { yPercent: -20, scale: 1.3, rotate: 7, opacity: 0.5 };
const CENTER = { yPercent: 0, scale: 1, rotate: 0, opacity: 1 };
const LEAVE = { yPercent: 20, scale: 1.3, rotate: -7, opacity: 0.5 };

export default function ArtSlides() {
  const { locale, t, href } = useI18n();
  const sections = useMemo(() => localizeArt(EN_SECTIONS, locale, t), [locale, t]);
  const slides = useMemo(
    () => [
      ...sections.map((sec) => ({ id: sec.id, label: sec.menu ?? sec.title })),
      { id: "contact", label: locale === "en" ? "Contact" : t("art.menu.contact") },
    ],
    [sections, locale, t],
  );
  const taormina = useMemo(
    () => (locale === "en" ? EN_TAORMINA : { ...EN_TAORMINA, title: t("art.artworks.workTitle") }),
    [locale, t],
  );
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const introVid = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(0);
  const [introMuted, setIntroMuted] = useState(true);
  // Tap on the intro film opens it in the same framed lightbox as the other works.
  const [introOpen, setIntroOpen] = useState(false);
  const introLb = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!introOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIntroOpen(false); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const src = introVid.current; const el = introLb.current;
    if (src && el) { el.currentTime = 0; el.muted = false; setIntroMuted(false); soloAudio(el); el.play().catch(() => { el.muted = true; setIntroMuted(true); el.play().catch(() => {}); }); src.pause(); }
    return () => {
      window.removeEventListener("keydown", onKey); document.body.style.overflow = prev;
      const s2 = introVid.current; if (s2) { s2.muted = true; setIntroMuted(true); s2.play().catch(() => {}); }
    };
  }, [introOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleIntroLb = () => { const el = introLb.current; if (!el) return; el.muted = !el.muted; setIntroMuted(el.muted); if (!el.muted) soloAudio(el); };

  useEffect(() => {
    const scroller = root.current;
    if (!scroller) return;
    gsap.registerPlugin(ScrollTrigger);
    // The page-by-page zoom-and-tilt works the same on phones (upright and sideways) as on the computer; only the system "reduce motion" setting turns it off.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // The whole page scrolls (not a block inside it), so Safari hides its own bars while scrolling.
    const sc = window;
    // Safari's bars hiding/showing change the screen height; nothing may rebuild because of that,
    // otherwise the page jumps, Safari shows its bars again, and it goes round in circles.
    ScrollTrigger.config({ ignoreMobileResize: true });
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;top:0;left:0;width:1px;height:100svh;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
    const stableH = () => probe.offsetHeight || window.innerHeight;
    document.documentElement.classList.add("art-doc");
    const phoneUpright = () => window.matchMedia("(max-width: 767px) and (orientation: portrait)").matches;
    const cleanups: Array<() => void> = [];
    const ctx = gsap.context(() => {
      scroller.querySelectorAll<HTMLElement>("[data-snap-item]").forEach((section, i) => {
        const inner = section.querySelector<HTMLElement>("[data-snap-inner]");
        if (!inner) return;

        ScrollTrigger.create({
          trigger: section, scroller: sc, start: "top center", end: "bottom center",
          onToggle: (self) => self.isActive && setActive(i),
        });

        if (reduce) return;
        // The section comes in tilted and is completely flat once its top reaches the top of the screen; it stays flat
        // while a section taller than the screen (phones) is read, and tilts away only when its bottom leaves the screen.
        // A section exactly one screen tall moves exactly as before.
        if (i > 0) {
          gsap.fromTo(inner, ENTER, { ...CENTER, ease: "none", force3D: true, immediateRender: true,
            scrollTrigger: { trigger: section, scroller: sc, start: "top bottom", end: () => (phoneUpright() ? "top 30%" : "top top"), scrub: true, invalidateOnRefresh: true } });
        }
        gsap.fromTo(inner, CENTER, { ...LEAVE, ease: "none", force3D: true, immediateRender: false,
          scrollTrigger: { trigger: section, scroller: sc, start: () => (phoneUpright() ? "bottom 55%" : "bottom bottom"), end: "bottom top", scrub: true, invalidateOnRefresh: true,
            onLeave: () => gsap.set(inner, { clearProps: "transform,opacity" }),
            onLeaveBack: () => gsap.set(inner, { clearProps: "transform,opacity" }) } });
      });

      // Upright phone: each section stops with its heading at the top of the screen (no tail of the previous section above it).
      // A section taller than the screen gets a second stop at its bottom (the marker right after it),
      // so the text and Read more can always be reached before the next section comes in.
      const centreFilms = () => {
        scroller.querySelectorAll<HTMLElement>("[data-snap-item]").forEach((section) => {
          section.style.scrollMarginTop = "";
          const end = section.nextElementSibling as HTMLElement | null;
          if (end?.hasAttribute("data-snap-end")) end.style.display = phoneUpright() && section.offsetHeight > stableH() + 4 ? "block" : "none";
        });
      };
      centreFilms();
      // recompute only when the width changes (phone turned), never when Safari's bars move
      let lastW = window.innerWidth;
      const onResize = () => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; centreFilms(); } };
      window.addEventListener("resize", onResize);
      const t1 = window.setTimeout(centreFilms, 1200);
      // fonts and films settle after the first paint: measure again whenever a section changes size
      const sizes = new WeakMap<Element, number>();
      const ro = new ResizeObserver((entries) => {
        let changed = false;
        entries.forEach((e) => { const h = Math.round(e.contentRect.height); if (sizes.get(e.target) !== h) { sizes.set(e.target, h); changed = true; } });
        if (changed) centreFilms();
      });
      scroller.querySelectorAll<HTMLElement>("[data-snap-item] .sec-grid").forEach((g) => ro.observe(g));
      document.fonts?.ready.then(centreFilms).catch(() => {});
      cleanups.push(() => { window.removeEventListener("resize", onResize); probe.remove(); window.clearTimeout(t1); ro.disconnect(); });

      ScrollTrigger.create({
        scroller: sc, start: 0, end: "max",
        onUpdate: (self) => { if (bar.current) bar.current.style.transform = `scaleY(${self.progress})`; },
      });
    }, scroller);

    return () => { cleanups.forEach((f) => f()); ctx.revert(); document.documentElement.classList.remove("art-doc"); };
  }, []);

  const go = (i: number) => {
    const el = root.current?.querySelector<HTMLElement>(`[data-index="${i}"]`);
    el?.scrollIntoView({ behavior: "smooth" });
  };

  // A link like /art/#food-restaurants (the home carousel) opens straight on that section.
  useEffect(() => {
    const jump = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const i = slides.findIndex((s) => s.id === id);
      const el = root.current?.querySelector<HTMLElement>(`[data-index="${i}"]`);
      if (i > 0 && el) { el.scrollIntoView({ behavior: "auto" }); setActive(i); }
    };
    const t = setTimeout(jump, 0);
    window.addEventListener("hashchange", jump);
    return () => { clearTimeout(t); window.removeEventListener("hashchange", jump); };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.tagName === "INPUT") return;
      if (document.querySelector("[data-readmore]")) return;
      if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); go(Math.min(active + 1, slides.length - 1)); }
      if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); go(Math.max(active - 1, 0)); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  // Intro reel: muted autoplay while slide 0 is active, paused otherwise.
  useEffect(() => {
    const el = introVid.current; if (!el) return;
    if (introMuted) el.muted = true;
    el.defaultMuted = true;
    if (active === 0) el.play().catch(() => { el.muted = true; setIntroMuted(true); el.play().catch(() => {}); });
    else el.pause();
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleIntroSound = () => {
    const el = introVid.current;
    if (!el) return;
    el.muted = !el.muted;
    setIntroMuted(el.muted);
    if (!el.muted) soloAudio(el);
    if (el.paused) el.play().catch(() => {});
  };
  // When another video takes the sound, this icon shows muted again.
  useEffect(() => {
    const el = introVid.current; if (!el) return;
    const sync = () => setIntroMuted(el.muted);
    el.addEventListener("volumechange", sync);
    return () => el.removeEventListener("volumechange", sync);
  }, []);

  const slide = "relative h-[100svh] w-full snap-start snap-always overflow-hidden bg-[#0B0B0C]";
  const inner = "h-full w-full will-change-transform origin-center";

  return (
    <div className="relative art-theme art-page">
      {/* Approved menu: large vertical labels, only the open section and its two neighbours are shown. */}
      <nav aria-label={locale === "en" ? "Sections" : t("common.sections")} className="fixed left-3 sm:left-5 top-14 sm:top-[72px] bottom-4 z-40 flex items-center gap-2 sm:gap-3 w-12 pointer-events-none">
        <div className="relative self-stretch my-6 w-px bg-[#3A3632] shrink-0">
          <div ref={bar} className="absolute inset-0 bg-[#C9A962] origin-top" style={{ transform: "scaleY(0)" }} />
        </div>
        <ol className="flex flex-col items-center gap-7 max-h-full overflow-visible shrink-0 pointer-events-auto">
          {slides.map((s, i) => {
            const on = i === active;
            if (Math.abs(i - active) > 1) return null;
            return (
              <li key={s.id} className="flex">
                <button onClick={() => go(i)} aria-label={s.label.replace("\n", " ")} aria-current={on ? "true" : undefined}
                  className={`relative font-body uppercase whitespace-nowrap flex flex-row-reverse leading-[1.2] rotate-180 tracking-[0.18em] transition-colors duration-300 ${on ? "text-[#F2EDE6] text-[16px] border-r border-[#C9A962] pr-1.5" : "text-[#8A837A] text-[13px] hover:text-[#C9A962]"}`}>
                  {/* Each line is its own vertical column, so Safari never clips the second line. */}
                  {s.label.split("\n").map((line, k) => <span key={k} className="block [writing-mode:vertical-rl]">{line}</span>)}
                </button>
              </li>
            );
          })}
          {/* Pricing is its own page: the last menu label, shown next to Contact, opens it. */}
          {SHOW_PRICING && active >= slides.length - 2 ? (
            <li className="flex">
              <Link href={href("/pricing")} aria-label={locale === "en" ? "Pricing" : t("art.menu.pricing")} className="relative font-body uppercase whitespace-nowrap flex flex-row-reverse leading-[1.2] rotate-180 tracking-[0.18em] text-[#8A837A] text-[13px] hover:text-[#C9A962] transition-colors duration-300">
                <span className="block [writing-mode:vertical-rl]">{locale === "en" ? "Pricing" : t("art.menu.pricing")}</span>
              </Link>
            </li>
          ) : null}
        </ol>
      </nav>

      <div ref={root} className="relative w-full">
        {/* Slide 0: Art headline — Taormina stand-in for showreel; Safari needs muted start + sound icon */}
        {introOpen && typeof document !== "undefined" && createPortal(
          <div role="dialog" aria-modal="true" aria-label={taormina.title} onClick={() => setIntroOpen(false)} className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/85 max-md:bg-black backdrop-blur-sm p-4 max-md:p-0">
            <div onClick={(e) => e.stopPropagation()} className="relative aspect-video bg-black border border-white/15 rounded-xl overflow-hidden shadow-2xl max-md:border-0 max-md:rounded-none max-md:shadow-none" style={{ width: "min(90vw, calc(90svh * 16 / 9))" }}>
              <video ref={introLb} src={pickSrc(taormina.src, isPhone())} onError={fallbackToOriginal} poster={taormina.poster} loop playsInline autoPlay muted={introMuted} className="absolute inset-0 h-full w-full object-contain" />
              <SoundToggle muted={introMuted} onClick={toggleIntroLb} className="right-2 bottom-2" />
              <VideoScrubber video={introLb} pillClassName="!right-11" always />
              <button onClick={() => setIntroOpen(false)} aria-label="Close" className="absolute right-3 top-3 h-9 w-9 rounded-full bg-black/60 text-white text-xl leading-none border border-white/20 hover:bg-black/80">×</button>
            </div>
          </div>, document.body)}

        {sections.map((s, i) => {
          const animation = s.id === "animation";
          const aspect: "video" | "portrait" = s.portrait || s.hybrid ? "portrait" : "video";
          const on = active === i;
          const near = Math.abs(active - i) <= 1;
          return (
            <Fragment key={s.id}>
            <section data-snap-item data-index={i} id={s.id} className={slide}>
              <div data-snap-inner className={inner}>
                {/* Computer: heading across the full width on top; under it 1/3 text | 2/3 media. Phone: heading above the media, description under it. */}
                <div className={`sec-grid art-grid h-full w-full grid grid-rows-[auto_auto_1fr] content-start md:content-stretch md:grid-rows-1 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] [&>*:nth-child(2)]:order-2 md:[&>*:nth-child(2)]:order-none gap-4 md:gap-8 pl-16 sm:pl-[4.5rem] pr-4 md:pr-6 pt-20 pb-6 md:pb-8`}>
                  <div className="sec-text contents md:flex md:flex-col md:justify-center md:pl-8 min-w-0">
                    <div className="sec-head order-1 md:order-none">
                      <h2 className="font-display font-normal text-3xl md:text-5xl leading-[1.05] mb-3 md:mb-5">{s.title}</h2>
                      <div className="gold-rule md:mb-3" />
                    </div>
                    <div className="sec-body order-3 md:order-none min-w-0">
                    {s.short ? (
                      <div className={`mt-3 md:mt-6 pl-4 md:pl-0 max-w-xl`}>
                        <ul className={`short-list short-flow m-0 p-0 list-none flex flex-col gap-4 md:gap-[78px] text-[15px] leading-[1.55] font-normal text-[#E4DED5] md:text-[18px]`}>
                          {s.short.map((lines) => (
                            <li key={lines[0]} className="relative pl-5 [text-wrap:pretty]">
                              <span aria-hidden="true" className="absolute left-0 top-[0.65em] h-[5px] w-[5px] rounded-full bg-[#C9A962]" />
                              {lines.join(" ")}
                            </li>
                          ))}
                        </ul>
                        {s.more ? <ReadMore title={s.title} more={s.more} /> : null}
                      </div>
                    ) : s.text ? (
                      <p className="mt-2 text-[13px] md:text-base leading-relaxed text-[#CFC8BE] max-w-xl">{s.text}</p>
                    ) : null}
                    {s.note && !s.short ? <p className="label mt-3 opacity-70">{s.note}</p> : null}
                    </div>
                  </div>
                  {s.main && s.reel ? (
                    // Big film at the same size as Brand & Fashion Films (full column width, 16:9); the ribbon takes the rest of the height.
                    <MainReel main={s.main} reel={s.reel} on={on} near={near} start={s.reelStart} />
                  ) : s.reel ? (
                    <div className="min-h-0 min-w-0 flex items-center">
                      <Reel items={s.reel} heightCss="var(--ph)" />
                    </div>
                  ) : s.hybrid && s.video ? (
                    // Film sets the height; carousel matches it (4:5 box, wider). See .hybrid-media in globals.css.
                    <div className="hybrid-media min-h-0 min-w-0 h-[var(--ph)] md:h-auto">
                      <WorkVideo v={s.video} aspect="portrait" active={on} near={near} className="hybrid-film" />
                      <HybridCarousel active={on} className="hybrid-carousel" />
                    </div>
                  ) : s.videos ? (
                    <div className="min-h-0 min-w-0 flex items-center justify-center gap-3">
                      {/* Several videos: only the first autoplays, the rest wait for a tap */}
                      {s.videos.map((v, k) => (
                        <WorkVideo key={v.src} v={v} aspect={aspect} active={on} near={near} auto={k === 0} className="min-w-0 flex-1 max-w-[calc(var(--ph)*9/16)]" />
                      ))}
                    </div>
                  ) : s.video ? (
                    <div className="min-h-0 min-w-0 flex items-center justify-center">
                      <WorkVideo v={s.video} aspect={aspect} active={on} near={near} className={aspect === "portrait" ? "h-[var(--ph)] !w-[calc(var(--ph)*9/16)]" : undefined} />
                    </div>
                  ) : null}
                </div>
              </div>
            </section>
            {/* Second stop at the bottom of a section taller than the phone screen (switched on in centreFilms).
                It is placed one small-screen height above the section's end and stops with its top at the top of the screen,
                so the stop never moves when Safari's bars show or hide (a stop tied to the screen's bottom edge kept
                jumping with the bars and made the page shake). */}
            <div data-snap-end aria-hidden="true" className="relative h-0 w-full snap-start snap-always" style={{ display: "none", top: "-100svh" }} />
            </Fragment>
          );
        })}


        <section data-snap-item data-index={sections.length} id="contact" className={slide}>
          <div data-snap-inner className={inner}>
            <div className="h-full flex flex-col">
            <div className="flex-1 flex flex-col items-center justify-center text-center pl-16 sm:pl-[4.5rem] lg:pl-24 pr-6">
              <div className="label mb-3">{locale === "en" ? "Contact" : t("art.cta.kicker")}</div>
              <h2 className="font-display font-normal text-3xl md:text-5xl mb-6">{locale === "en" ? "Start a project" : t("art.cta.title")}</h2>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                <Link href={href("/contact")} className="frame-btn">{locale === "en" ? "Contact" : t("art.cta.contact")}</Link>
                {SHOW_PRICING && <Link href={href("/pricing")} className="frame-btn">{locale === "en" ? "Get Estimated Prices" : t("art.cta.getPrices")}</Link>}
              </div>
            </div>
            <SiteFooter className="shrink-0 mt-8 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]" />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
