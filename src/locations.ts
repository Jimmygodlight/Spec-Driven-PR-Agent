// A location may contain several offices. Expand each separately so a state
// abbreviation in one country cannot change the meaning of another office.
const metros = [
  {
    city: "Sydney",
    state: /\b(NSW|New South Wales)\b/i,
    suburbs:
      /\b(Casula|Arndell Park|Marsden Park|King['’]?s Park|North Ryde|Macquarie Park|Parramatta|Chatswood|Surry Hills|Pyrmont|Barangaroo|Ultimo|Haymarket|Redfern|Eveleigh|Mascot|Alexandria|Bella Vista|Norwest|Baulkham Hills|Blacktown|Huntingwood|Rhodes|St Leonards|Lane Cove|Wetherill Park|Moorebank|Botany|Eastern Creek|Homebush|Zetland|Wynyard|Penrith|Strathfield|Camperdown|Kensington|Glebe|Darlinghurst|Paddington|Crows Nest|Hornsby|Bankstown|Silverwater|Rydalmere|Rosebery|Rooty Hill|Lidcombe|Ryde|Brookvale|Erskine Park|Chippendale|Liverpool|Frenchs Forest|Belrose|Warriewood|North Sydney|Gladesville|Lindfield|Dee Why|Manly|North Shore|Artarmon|Castle Hill)\b/i,
  },
  {
    city: "Melbourne",
    state: /\b(VIC|Victoria)\b/i,
    suburbs:
      /\b(Clayton|Carlton|Sunbury|Southbank|Docklands|Werribee|Parkville|Dandenong|Richmond|Cremorne|South Yarra|Hawthorn|Port Melbourne|Mulgrave|Bundoora|Collingwood|Burnley|Fitzroy|Scoresby|Tullamarine|South Wharf|Notting Hill|Box Hill|Moorabbin)\b/i,
  },
  {
    city: "Brisbane",
    state: /\b(QLD|Queensland)\b/i,
    suburbs:
      /\b(Morningside|Fortitude Valley|Bowen Hills|Milton|Newstead|Toowong|St Lucia|Eight Mile Plains|Eagle Farm|South Bank|Spring Hill|Kelvin Grove)\b/i,
  },
  {
    city: "Perth",
    state: /\b(WA|Western Australia)\b/i,
    suburbs:
      /\b(King['’]?s Park|Subiaco|Fremantle|Joondalup|Osborne Park|Welshpool|Nedlands|Bentley|Balcatta)\b/i,
  },
];

export function metroAreas(location: string): string[] {
  const labels = location.split(/[;•]/);
  return metros
    .filter(({ city, state, suburbs }) =>
      labels.some((part) => {
        if (!state.test(part) || !suburbs.test(part)) return false;
        if (city === "Perth" && !/\b(Australia|AU|Perth)\b/i.test(part)) return false;
        const explicit =
          /\b(NSW|VIC|QLD|WA|TAS|ACT|SA|NT|New South Wales|Victoria|Queensland|Western Australia|South Australia|Tasmania)\b/i.exec(
            part,
          );
        return (
          (!explicit || state.test(explicit[0])) && !part.toLowerCase().includes(city.toLowerCase())
        );
      }),
    )
    .map(({ city }) => city);
}

export function locationMatches(location: string, query: string): boolean {
  const search = query.trim().toLowerCase();
  if (!search || location.toLowerCase().includes(search)) return true;
  const metro = metros.find(({ city }) => `greater ${city.toLowerCase()}` === search);
  if (metro && location.toLowerCase().includes(metro.city.toLowerCase())) return true;
  return metroAreas(location).some((city) => city === metro?.city || city.toLowerCase() === search);
}

// Use one rule for Australian results and the weekly publication safeguard.
export const australia =
  /\b(australia|au|sydney|melbourne|brisbane|perth|adelaide|canberra|hobart|gold coast|queensland|new south wales|nsw|victoria, au)\b/i;
export function australianOffice(part: string) {
  return (
    (australia.test(part) || metroAreas(part).length > 0) &&
    !/\b(Florida|FL|Nova Scotia|Canada|United States|USA|US|Scotland)\b/i.test(part)
  );
}
