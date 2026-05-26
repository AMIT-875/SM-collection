import { motion } from "framer-motion";

const logoStars = [
  { left: "6%", top: "10%", size: 112, opacity: 0.08, blur: "blur-[1px]", delay: 0 },
  { left: "18%", top: "62%", size: 64, opacity: 0.1, blur: "", delay: 0.4 },
  { left: "35%", top: "18%", size: 44, opacity: 0.08, blur: "blur-sm", delay: 0.8 },
  { left: "56%", top: "8%", size: 82, opacity: 0.12, blur: "", delay: 0.2 },
  { left: "72%", top: "72%", size: 128, opacity: 0.07, blur: "blur-[2px]", delay: 0.7 },
  { left: "86%", top: "20%", size: 54, opacity: 0.11, blur: "", delay: 1 },
  { left: "10%", top: "84%", size: 38, opacity: 0.09, blur: "blur-sm", delay: 1.2 },
  { left: "44%", top: "78%", size: 70, opacity: 0.08, blur: "", delay: 0.5 },
  { left: "91%", top: "52%", size: 34, opacity: 0.1, blur: "blur-[1px]", delay: 0.9 }
];

const AuthLogoBackground = ({ logo, siteName = "SM Collections" }) => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#2b2518_0%,#080808_38%,#000_100%)]" />
    {logoStars.map((star, index) => (
      <motion.div
        key={`${star.left}-${star.top}`}
        className={`absolute ${star.blur}`}
        style={{ left: star.left, top: star.top, width: star.size, opacity: star.opacity }}
        animate={{ y: [0, -12, 0], rotate: [0, index % 2 ? -3 : 3, 0] }}
        transition={{ duration: 7 + index, repeat: Infinity, ease: "easeInOut", delay: star.delay }}
      >
        {logo ? (
          <img src={logo} alt="" className="w-full object-contain brightness-125 contrast-125 grayscale" />
        ) : (
          <div className="font-display text-3xl font-semibold text-gold">{siteName.split(" ").map((word) => word[0]).join("")}</div>
        )}
      </motion.div>
    ))}
    <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/20 to-black/70" />
  </div>
);

export default AuthLogoBackground;
