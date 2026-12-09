import CompanyAbout from "./CompanyAbout";

const EPOCHS = [
  {
    year: "2008",
    titleKey: "about.epoch.y2008.title",
    descKey: "about.epoch.y2008.desc",
  },
  {
    year: "2012",
    titleKey: "about.epoch.y2012.title",
    descKey: "about.epoch.y2012.desc",
  },
  {
    year: "2016",
    titleKey: "about.epoch.y2016.title",
    descKey: "about.epoch.y2016.desc",
  },
  {
    year: "2020",
    titleKey: "about.epoch.y2020.title",
    descKey: "about.epoch.y2020.desc",
  },
  {
    year: "2024",
    titleKey: "about.epoch.y2024.title",
    descKey: "about.epoch.y2024.desc",
  },
];

export default function About() {
  return <CompanyAbout milestones={EPOCHS} />;
}
