"use client";

import { useTheme } from "next-themes";
import Image from "next/image";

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
  return (
    <Image
      src={theme === "light" ? `/images/${src}.png` : `/images/${src}-dark.png`}
      alt={alt}
      width={width}
      height={height}
      className={className}
      priority={priority}
    />
  );
};

export default ThemeImage;
