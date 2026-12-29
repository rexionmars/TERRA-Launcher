import type { ReactNode } from "react";

// Glyphs from TERRA Earth Observation (geosense-infer), reused here as JSX.
// TERRA line icons are GPL-3.0. The KDE Breeze glyphs are LGPL-3.0-or-later.
// Licence texts and the Breeze copyright notice are in public/licenses.
function icon(body: ReactNode) {
  return function TerraIcon({ className }: { className?: string }) {
    return (
      <svg
        className={className ? `terra-icon ${className}` : "terra-icon"}
        viewBox="0 0 16 16"
        width="16"
        height="16"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        {body}
      </svg>
    );
  };
}

export const EyeIcon = icon(
  <>
    <path d="M1.5 8 C3.1 4.9 5.4 3.5 8 3.5 C10.6 3.5 12.9 4.9 14.5 8 C12.9 11.1 10.6 12.5 8 12.5 C5.4 12.5 3.1 11.1 1.5 8 Z" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" strokeWidth="1" />
  </>,
);

export const EyeOffIcon = icon(
  <>
    <path d="M2.2 2.2 L13.8 13.8" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    <path d="M6.4 3.8 C6.9 3.6 7.5 3.5 8 3.5 C10.6 3.5 12.9 4.9 14.5 8 C13.8 9.4 12.9 10.4 11.9 11.2" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9.7 12.2 C9.2 12.4 8.6 12.5 8 12.5 C5.4 12.5 3.1 11.1 1.5 8 C2.2 6.6 3.1 5.6 4.1 4.8" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6.5 6.5 A2.2 2.2 0 0 0 9.5 9.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
  </>,
);

export const OpenIcon = icon(
  <>
    <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6.5 5.25 L11 8 L6.5 10.75 Z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
  </>,
);

export const FolderIcon = icon(
  <>
    <path d="M2.5 12.5 V3.5 Q2.5 2.5 3.5 2.5 H5.75 L7.25 4 H11.5 Q12.5 4 12.5 5 V6.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M2.5 12.5 L4.5 7.5 Q4.75 6.5 5.75 6.5 H14 Q15 6.5 14.6 7.5 L12.5 12.5 Q12.25 13.5 11.25 13.5 H3.5 Q2.5 13.5 2.5 12.5 Z" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
  </>,
);

export const ReleaseIcon = icon(
  <>
    <path d="M6.5 4 Q6.5 9 11.5 9 Q6.5 9 6.5 14 Q6.5 9 1.5 9 Q6.5 9 6.5 4 Z" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12.25 1.35 Q12.25 3.75 14.65 3.75 Q12.25 3.75 12.25 6.15 Q12.25 3.75 9.85 3.75 Q12.25 3.75 12.25 1.35 Z" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
  </>,
);

export const SaveIcon = icon(
  <>
    <path d="M2.5 3.5 Q2.5 2.5 3.5 2.5 H11 L13.5 5 V12.5 Q13.5 13.5 12.5 13.5 H3.5 Q2.5 13.5 2.5 12.5 Z" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 2.5 V5.5 H10 V2.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="4.5" y="8.5" width="7" height="5" rx="0.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
  </>,
);

export const DeleteIcon = icon(
  <>
    <path d="M2.5 4.5 H13.5 M6.25 4.5 V2.5 H9.75 V4.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4 4.5 L4.75 13.5 Q4.85 14.5 5.85 14.5 H10.15 Q11.15 14.5 11.25 13.5 L12 4.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6.75 7 V12 M9.25 7 V12" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
  </>,
);

export const SignInIcon = icon(
  <>
    <path d="M9.5 2.5 H12.5 Q13.5 2.5 13.5 3.5 V12.5 Q13.5 13.5 12.5 13.5 H9.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M2.5 8 H10.5 M8 5.5 L10.5 8 L8 10.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
  </>,
);

export const SignOutIcon = icon(
  <>
    <path d="M6.5 2.5 H3.5 Q2.5 2.5 2.5 3.5 V12.5 Q2.5 13.5 3.5 13.5 H6.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5.5 8 H13.5 M11 5.5 L13.5 8 L11 10.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
  </>,
);

export const UserIcon = icon(
  <>
    <path d="m429.71429 533.79074a3 3 0 0 0 -3 3 3 3 0 0 0 3 3 3 3 0 0 0 3 -3 3 3 0 0 0 -3 -3m0 1a2 2 0 0 1 2 2 2 2 0 0 1 -2 2 2 2 0 0 1 -2 -2 2 2 0 0 1 2 -2m0 6a5 4.5 0 0 0 -5 4.5 5 4.5 0 0 0 .0332 .5h9.93a5 4.5 0 0 0 .0371 -.5 5 4.5 0 0 0 -5 -4.5m.00005 1a4 3.5 0 0 1 3.95508 3h-7.91a4 3.5 0 0 1 3.95508 -3" transform="translate(-421.71-531.79)" />
  </>,
);

export const UserPlusIcon = icon(
  <>
    <path d="M8 2A3 3 0 0 0 5 5 3 3 0 0 0 8 8 3 3 0 0 0 11 5 3 3 0 0 0 8 2M8 3A2 2 0 0 1 10 5 2 2 0 0 1 8 7 2 2 0 0 1 6 5 2 2 0 0 1 8 3M8 9A5 4.5 0 0 0 3 13.5 5 4.5 0 0 0 3.033203 14H8V13H4.045A4 3.5 0 0 1 8 10zM11 9V11H9V12H11V14H12V12H14V11H12V9z" />
  </>,
);

export const CameraIcon = icon(
  <>
    <path d="M 11 2 L 11 3 L 1 3 L 1 13 L 15 13 L 15 3 L 14 3 L 14 2 L 11 2 z M 2 4 L 14 4 L 14 12 L 2 12 L 2 4 z M 6 5 A 3 3 0 0 0 3 8 A 3 3 0 0 0 6 11 A 3 3 0 0 0 9 8 A 3 3 0 0 0 6 5 z M 6 6 A 2 2 0 0 1 8 8 A 2 2 0 0 1 6 10 A 2 2 0 0 1 4 8 A 2 2 0 0 1 6 6 z" />
  </>,
);

export const ImageIcon = icon(
  <>
    <path d="M 2 2 L 2 13.28125 L 2 14 L 8 14 L 8 10 L 7.65625 10.34375 L 6.3125 9 L 6.28125 9 L 3 12.28125 L 3 3 L 13 3 L 13 8 L 14 8 L 14 2 L 2 2 z M 6 4 C 4.8954305 4 4 4.8954305 4 6 C 4 7.1045695 4.8954305 8 6 8 C 7.1045695 8 8 7.1045695 8 6 C 8 4.8954305 7.1045695 4 6 4 z M 11 9 L 11 11 L 9 11 L 9 12 L 11 12 L 11 14 L 12 14 L 12 12 L 14 12 L 14 11 L 12 11 L 12 9 L 11 9 z" />
  </>,
);

export const PlusIcon = icon(
  <path d="M3 8h10M8 3v10" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />,
);

export const UploadIcon = icon(
  <path d="M8 10V2.5M4.5 6 8 2.5 11.5 6M3 10v3h10v-3" fill="none" stroke="currentColor"
    strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />,
);

export const BackIcon = icon(
  <>
    <path d="M4.293 8l6 6 .707-.707L5.707 8 11 2.707 10.293 2l-6 6z" />
  </>,
);

export const RefreshIcon = icon(
  <>
    <path d="m8 2a6 6 0 0 0-5.9082031 5h1.0234375a5 5 0 0 1 4.8847656-4 5 5 0 0 1 4.564453 3h-3.564453v1h3.896484 0.103516 0.914062 0.085938v-5h-1v2.6894531a6 6 0 0 0-5-2.6894531zm-6 7v5h1v-2.699219a6 6 0 0 0 5 2.699219 6 6 0 0 0 5.908203-5h-1.023437a5 5 0 0 1-4.884766 4 5 5 0 0 1-4.5546875-3h3.5546875v-1h-3.8847656-0.1152344-0.9082031-0.0917969z" />
  </>,
);

export const CheckIcon = icon(
  <>
    <path d="M 13.273438 3.5 L 5.6367188 11.060547 L 2.7265625 8.1796875 L 2 8.9003906 L 4.9082031 11.779297 L 5.6367188 12.5 L 6.7265625 11.419922 L 14 4.2207031 L 13.273438 3.5 z" />
  </>,
);

export const CloseIcon = icon(
  <>
    <g strokeLinecap="square">
      <path d="m4 4 8 8m-8 0 8-8" />
      <path d="M 4,3.1523438 3.1523438,4 7.1523437,8 3.1523438,12 4,12.847656 8,8.8476563 12,12.847656 12.847656,12 8.8476563,8 12.847656,4 12,3.1523438 8,7.1523437 Z" />
    </g>
  </>,
);

export const RepositoryIcon = icon(
  <>
    <path d="M 6 2 C 4.895478 2 4 2.8954778 4 4 L 4 6 L 4 7 C 4 7.2761493 3.7761423 7.5 3.5 7.5 L 3 7.5 L 3 8.5 L 3.5 8.5 C 3.7761423 8.5 4 8.7238507 4 9 L 4 10 L 4 11 L 4 12 C 4 13.104597 4.8954307 14 6 14 L 7 14 L 7 13 L 6 13 C 5.4477157 13 5 12.552299 5 12 L 5 11 L 5 10 L 5 9 C 5 8.617501 4.8607153 8.2649743 4.625 8 C 4.8607153 7.7350257 5 7.382499 5 7 L 5 6 L 5 5.71875 L 5 4 C 5 3.4477014 5.4477765 3 6 3 L 7 3 L 7 2 L 6 2 z M 9 2 L 9 3 L 10 3 C 10.552224 3 11 3.4477014 11 4 L 11 5.71875 L 11 6 L 11 7 C 11 7.382499 11.139285 7.7350257 11.375 8 C 11.139285 8.2649743 11 8.617501 11 9 L 11 10 L 11 11 L 11 12 C 11 12.552299 10.552284 13 10 13 L 9 13 L 9 14 L 10 14 C 11.104569 14 12 13.104597 12 12 L 12 11 L 12 10 L 12 9 C 12 8.7238507 12.223858 8.5 12.5 8.5 L 13 8.5 L 13 7.5 L 12.5 7.5 C 12.223858 7.5 12 7.2761493 12 7 L 12 6 L 12 4 C 12 2.8954778 11.104522 2 10 2 L 9 2 z" />
  </>,
);

export const AppsIcon = icon(
  <>
    <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="9" y="2.5" width="4.5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="9" y="9" width="4.5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
  </>,
);

export const ResearchIcon = icon(
  <>
    <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1" />
    <ellipse cx="8" cy="8" rx="2.5" ry="5.5" fill="none" stroke="currentColor" strokeWidth="1" />
    <path d="M2.5 8 H13.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
  </>,
);

export const SidebarIcon = icon(
  <>
    <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6.5 2.5 V13.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
  </>,
);

export const MoreIcon = icon(
  <>
    <circle cx="3.5" cy="8" r="1.2" />
    <circle cx="8" cy="8" r="1.2" />
    <circle cx="12.5" cy="8" r="1.2" />
  </>,
);

export const ExternalArrowIcon = icon(
  <>
    <path d="M5 11 L11 5 M6.5 5 H11 V9.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
  </>,
);

