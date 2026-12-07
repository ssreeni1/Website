import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About — Saneel Sreeni",
  description:
    "Saneel Sreeni runs independent AI deployments for enterprises.",
  alternates: {
    canonical: "/about/",
  },
};

const externalLinkProps = {
  target: "_blank",
  rel: "noreferrer",
} as const;

export default function AboutPage() {
  return (
    <main className="about-page">

      <article className="about-copy" aria-labelledby="about-title">
        <h1 id="about-title">About Saneel Sreeni</h1>

        <p>
          I work on diffusing frontier intelligence to our most critical
          industries.
        </p>

        <p>
          I’ve been fortunate enough to wear many different{" "}
          <a
            href="https://www.linkedin.com/in/snlsrn/"
            {...externalLinkProps}
          >
            hats
          </a>{" "}
          in my life. I also went to{" "}
          <a href="https://met.berkeley.edu/" {...externalLinkProps}>Cal</a>;
          Go Bears!
        </p>

        <p>
          I play a lot of backgammon, MOBA/TCG/roguelike games and love
          motorsports and climbing.
        </p>

        <p>
          I also think a lot about{" "}
          <a href="https://atlaseternal.xyz" {...externalLinkProps}>
            cultural permanence
          </a>
          , frontier markets, and{" "}
          <a href="https://center.study/" {...externalLinkProps}>
            philosophy/theology
          </a>
          .
        </p>

        <p>If any of that is interesting, please reach out.</p>


        <nav className="about-socials" aria-label="Social profiles">
          <a href="https://x.com/sanlsrni" {...externalLinkProps}>
            X
          </a>
          <Link href="/truth/">?</Link>
          <Link href="/investments/">$</Link>
        </nav>
      </article>
    </main>
  );
}
