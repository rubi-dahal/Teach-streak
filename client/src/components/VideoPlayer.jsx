// Plays a Blob. Fixes the "no duration" problem of MediaRecorder WebM files so
// the seek bar works.
import { useEffect, useRef, useState } from 'react';

export default function VideoPlayer({ blob, className = '' }) {
  const [url, setUrl] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    if (!blob) return undefined;
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);

  const onMeta = () => {
    const v = ref.current;
    if (v && v.duration === Infinity) {
      const fix = () => {
        v.removeEventListener('timeupdate', fix);
        v.currentTime = 0;
      };
      v.addEventListener('timeupdate', fix);
      v.currentTime = 1e101;
    }
  };

  if (!url) return null;
  return (
    <video
      ref={ref}
      src={url}
      controls
      playsInline
      preload="metadata"
      onLoadedMetadata={onMeta}
      className={`w-full rounded-2xl bg-mist-950 ${className}`}
    />
  );
}
