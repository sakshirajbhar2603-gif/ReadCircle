import React, { useState } from 'react';
import { getInitials } from '../utils/format.ts';

interface BookCoverProps {
  src?: string;
  title: string;
  author: string;
  genre?: string;
  className?: string;
}

const COVER_PALETTES = [
  'bg-light-surface-variant text-light-primary border-light-outline-variant',
  'bg-light-secondary-container/60 text-light-on-secondary-container border-light-outline-variant',
  'bg-light-surface-container-high text-light-on-surface border-light-outline-variant',
];

export const BookCover: React.FC<BookCoverProps> = ({
  src,
  title,
  author,
  genre,
  className = 'w-full h-56',
}) => {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`${title} cover`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${className} object-cover`}
      />
    );
  }

  const palette = COVER_PALETTES[title.length % COVER_PALETTES.length];
  return (
    <div
      className={`${className} ${palette} border flex flex-col justify-between p-4 select-none overflow-hidden`}
      aria-label={`${title} by ${author}`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-current/20 pb-2">
        <span className="font-mono text-label-sm tracking-wide truncate">
          {genre || 'ReadCircle'}
        </span>
        <span className="material-symbols-outlined text-title-md opacity-70" aria-hidden="true">
          menu_book
        </span>
      </div>
      <div className="my-auto py-2">
        <p className="font-headline text-headline-sm leading-snug line-clamp-3">{title}</p>
      </div>
      <p className="font-body text-body-sm opacity-80 truncate border-t border-current/20 pt-2">
        {author}
      </p>
    </div>
  );
};

interface UserAvatarProps {
  src?: string;
  name: string;
  sizeClass?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  sizeClass = 'w-8 h-8 text-label-md',
}) => {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`${name} profile`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-light-outline-variant shrink-0`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} rounded-full bg-light-secondary-container text-light-on-secondary-container border border-light-outline-variant inline-flex items-center justify-center font-label font-semibold shrink-0`}
      aria-label={`${name} avatar`}
    >
      {getInitials(name)}
    </span>
  );
};

interface HeroIllustrationProps {
  src: string;
}

export const HeroIllustration: React.FC<HeroIllustrationProps> = ({ src }) => {
  const [failed, setFailed] = useState(false);

  if (!failed) {
    return (
      <img
        src={src}
        alt="Open book and tea on warm linen table"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-72 sm:h-96 rounded-md border border-light-outline-variant object-cover"
      />
    );
  }

  return (
    <div className="w-full h-72 sm:h-96 rounded-md border border-light-outline-variant bg-light-surface-container-low p-8 flex flex-col justify-between">
      <div className="flex items-center justify-between text-light-on-surface-variant">
        <span className="font-label text-label-md">Curated Indian Reading Workspace</span>
        <span className="material-symbols-outlined text-headline-md text-light-primary" aria-hidden="true">
          local_library
        </span>
      </div>
      <div className="flex flex-col gap-3 max-w-md">
        <p className="font-headline text-headline-md text-light-on-surface">
          “A room without books is like a body without a soul.”
        </p>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Organize Want to Read, Currently Reading, and Finished shelves with spoiler-protected discussions.
        </p>
      </div>
      <div className="flex items-center gap-4 text-mono-md font-mono text-light-secondary tabular-nums">
        <span>8 Curated Titles</span>
        <span>·</span>
        <span>Spoiler-Safe Reviews</span>
      </div>
    </div>
  );
};
