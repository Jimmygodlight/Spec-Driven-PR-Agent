import { useId } from "react";
import type { Role, Skill } from "./model";

export function Logo() {
  return (
    <svg viewBox="0 0 44 39" aria-hidden="true" focusable="false">
      <circle cx="15" cy="21" r="13" fill="#0c4438" />
      <circle cx="28" cy="17" r="13" fill="#93d955" />
      <path d="M18.24 8.41a13 13 0 0 1 6.52 21.18A13 13 0 0 1 18.24 8.41Z" fill="#2a8a4a" />
    </svg>
  );
}

const marks = new Map([
  [
    "Mica Labs",
    {
      color: "#aa4021",
      background: "#ffe2cf",
      icon: <path d="M3 22V8l7 6 5-8 6 7 6-5v14l-6-5-6 8-5-7Z" />,
    },
  ],
  [
    "Tandem Bay",
    {
      color: "#634bb6",
      background: "#e2dcff",
      icon: <path d="M3 15 14 4h13L16 15ZM3 26l11-10h13L16 26Z" />,
    },
  ],
  [
    "Pocket Atlas",
    {
      color: "#2054a3",
      background: "#dbedff",
      icon: (
        <g>
          <path d="M15 2 27 24H3Zm0 10-5 9h10Z" fillRule="evenodd" />
          <circle cx="15" cy="20" r="2" />
        </g>
      ),
    },
  ],
  [
    "Daymark Studio",
    {
      color: "#876312",
      background: "#f7efb7",
      icon: (
        <g>
          <circle cx="15" cy="15" r="5" />
          <path
            d="M15 2v5m0 16v5M2 15h5m16 0h5M6 6l4 4m10 10 4 4M6 24l4-4m10-10 4-4"
            stroke="currentColor"
            strokeWidth="3"
          />
        </g>
      ),
    },
  ],
]);

export function CompanyMark({ role }: { role: Role }) {
  const mark = marks.get(role.company);
  return (
    <span
      className="co"
      aria-hidden="true"
      style={{
        color: mark?.color ?? "#14554a",
        background: mark?.background ?? "#dfefe5",
      }}
    >
      {mark ? (
        <svg viewBox="0 0 30 30" fill="currentColor" aria-hidden="true" focusable="false">
          {mark.icon}
        </svg>
      ) : (
        Array.from(role.company)[0]?.toUpperCase()
      )}
    </span>
  );
}

const disks = [
  { y: 221, top: "#57b3a7", side: "#216b67", rim: "#a5ebd4" },
  { y: 157, top: "#8ddcbc", side: "#298675", rim: "#c2f8e4" },
  { y: 93, top: "#d2f77b", side: "#70ac46", rim: "#eeffb5" },
];

export function Artwork({ skill }: { skill: Skill }) {
  const id = useId();
  return (
    <svg className="illus" viewBox="0 0 320 340" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={`${id}-hatch`} width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M1 0v5" stroke="#133c35" strokeWidth=".9" opacity=".65" />
        </pattern>
        <linearGradient id={`${id}-shine`}>
          <stop stopColor="#fff" stopOpacity="0" />
          <stop offset=".37" stopColor="#fff" stopOpacity=".32" />
          <stop offset=".8" stopColor="#fff" stopOpacity=".02" />
          <stop offset="1" stopColor="#03281c" stopOpacity=".14" />
        </linearGradient>
        <path id={`${id}-side`} d="M82 0a83 31 0 0 0 166 0v29a83 31 0 0 1-166 0Z" />
        <path id={`${id}-star`} d="M0-17Q1 0 13 0Q1 1 0 17Q-1 1-13 0Q-1 0 0-17" />
      </defs>
      <g transform="rotate(-9 160 164)" stroke="#081f1d" strokeWidth="2">
        <g fill="none" stroke="#baf2db" opacity=".63" strokeWidth="1.1">
          <ellipse
            cx="164"
            cy="186"
            rx="163"
            ry="93"
            transform="rotate(-28 164 186)"
            strokeDasharray="5 6"
          />
          <path d="M79 98v145m171-145v145" strokeDasharray="4 5" />
          <ellipse cx="165" cy="256" rx="101" ry="39" strokeDasharray="6 6" />
        </g>
        {disks.map(({ y, top, side, rim }) => (
          <g key={y} transform={`translate(0 ${y})`}>
            <use href={`#${id}-side`} fill={side} />
            <use href={`#${id}-side`} fill={`url(#${id}-hatch)`} />
            <use href={`#${id}-side`} fill={`url(#${id}-shine)`} />
            <ellipse cx="165" rx="83" ry="31" fill={top} />
            <ellipse cx="165" rx="73" ry="25" stroke={rim} strokeWidth="1.6" fill="none" />
            <circle cx="216" cy="38" r="4" fill="#fffac8" />
            <circle cx="231" cy="32" r="3.7" fill="#f5b664" />
          </g>
        ))}
        <text
          transform="translate(165 101) scale(1 .68)"
          textAnchor="middle"
          fontWeight="850"
          letterSpacing="-1"
          fontSize="29"
          stroke="none"
          fill="#254c39"
        >
          {skill}
        </text>
        <path
          d="M70 160 20 183v26l48 21m173-93 57-24V78"
          fill="none"
          stroke="#c2edb3"
          strokeWidth="1.5"
        />
        <circle cx="20" cy="182" r="6" fill="#d3fd7e" />
        <circle cx="298" cy="75" r="6" fill="#d3fd7e" />
      </g>
      <g fill="#edf9be">
        <use href={`#${id}-star`} transform="translate(53 89) scale(1.1)" />
        <use href={`#${id}-star`} transform="translate(263 218) scale(.91)" />
        <use href={`#${id}-star`} transform="translate(247 45) scale(.57)" />
        <use href={`#${id}-star`} transform="translate(98 293) scale(.5)" />
        <use href={`#${id}-star`} transform="translate(33 121) scale(.42)" />
      </g>
    </svg>
  );
}
