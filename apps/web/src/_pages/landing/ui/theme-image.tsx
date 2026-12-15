"use client";

import { useTheme } from "next-themes";
import Image from "next/image";
import { useEffect, useState } from "react";

interface ThemeImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  className: string;
  priority?: boolean;
}

const ThemeImage = ({
  alt,
  className,
  height,
  src,
  width,
  priority,
}: ThemeImageProps) => {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const currentTheme = mounted ? theme : "light";

  useEffect(() => {
    setMounted(true);
  }, []);
  return (
    <Image
      src={
        currentTheme === "light"
          ? `/images/${src}.png`
          : `/images/${src}-dark.png`
      }
      alt={alt}
      width={width}
      height={height}
      className={className}
      priority={priority}
    />
  );
};

export default ThemeImage;
