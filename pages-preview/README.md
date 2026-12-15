# AWS certification study hub

This static GitHub Pages preview offers concise guides for Cloud Practitioner (CLF-C02), AI Practitioner (AIF-C01), and AI Business Strategist (AIB-C01), and Solutions Architect – Associate (SAA-C03). AI Practitioner and Solutions Architect each include a 20-question untimed practice session and a 65-question simulation (90 minutes for AIF-C01 and 130 minutes for SAA-C03). Practice and simulation progress are stored separately in the browser. Portuguese AIF-C01 question copy is a community draft that has not been fully reviewed. SAA-C03 questions are in English.

The preview is adapted from [AWS Certification Simulation Demo](https://github.com/rezendehugo/aws-certification-simulation-demo/tree/c75bd49c44da2e94a07b01512e36aca742ded425), copyright 2026 Hugo Rezende, under the included MIT license. Question content is adapted from CloudCertPrep under the MIT license in `public/licenses/cloudcertprep-mit.txt`.

From the parent checkout, run `npm run build:preview` and `npm run e2e:preview`. The output is `dist-pages-preview/` and expects the GitHub Pages project path `/awstudy/`. It runs in the browser; the broader Node and SQLite application is a separate runtime. Static question answers are included in the downloaded files, so the preview is not suitable for administering an official exam.
