import { For, type JSX } from 'solid-js';
import { A } from '@solidjs/router';

// The game's page, plus the support and privacy pages its App Store listing links to.

export const SUPPORT_EMAIL = 'support@trevordrivendevelopment.com';
/** Set once the game is live on the App Store. */
const APP_STORE_URL: string | null = null;
const ASSETS = '/static/event-horizon-buffet';

const panelColor = '#4A6E8D';
const linkColor = '#7CE2FF';
const link = { color: linkColor, "text-decoration": 'underline' };

const Page = (props: { title: string; children: JSX.Element }) => (
  <div style={{ "max-width": '760px', margin: '0 auto', "line-height": '1.6' }}>
    <p style={{ margin: '0 0 8px 0' }}>
      <A href="/" style={link}>Home</A>
      {' / '}
      <A href="/event-horizon-buffet" style={link}>Event Horizon Buffet</A>
    </p>
    <h1 style={{ "margin-top": '8px' }}>{props.title}</h1>
    {props.children}
  </div>
);

const Panel = (props: { children: JSX.Element }) => (
  <div style={{ "background-color": panelColor, padding: '16px 20px', "border-radius": '8px', margin: '16px 0' }}>
    {props.children}
  </div>
);

const Email = () => <a href={`mailto:${SUPPORT_EMAIL}`} style={link}>{SUPPORT_EMAIL}</a>;

const screenshots = [
  { file: '01-title.jpg', alt: 'The title screen, with planets circling a black hole' },
  { file: '03-saturn.jpg', alt: "Eating Saturn's rings and moons" },
  { file: '04-jupiter.jpg', alt: "Jupiter's moons, with a fact about Io" },
  { file: '06-rankup.jpg', alt: 'A rank-up celebration' },
];

export const EventHorizonBuffetPage = () => (
  <div style={{ "max-width": '900px', margin: '0 auto', "line-height": '1.6' }}>
    <p style={{ margin: '0 0 8px 0' }}><A href="/" style={link}>Home</A></p>
    <header style={{ display: 'flex', "align-items": 'center', gap: '20px', "flex-wrap": 'wrap' }}>
      <img src={`${ASSETS}/icon.png`} alt="Event Horizon Buffet icon" style={{ width: '96px', height: '96px', "border-radius": '22px' }} />
      <div>
        <h1 style={{ margin: '0' }}>Event Horizon Buffet</h1>
        <p style={{ margin: '4px 0 0 0', opacity: 0.85 }}>A relaxed space game for young planet fans. iPhone.</p>
      </div>
    </header>

    <Panel>
      <p style={{ margin: '0 0 12px 0' }}>
        Swipe to steer a tiny, hungry black hole through space. Eat stardust and space rocks to grow,
        then moons, planets, giant stars and whole galaxies. There's no rush and no way to lose.
      </p>
      <p style={{ margin: '0 0 12px 0' }}>
        Every level teaches one big idea about space, with 288 real facts read aloud by a friendly
        narrator, a picture quiz after each win, and a Space Book that collects everything you find.
      </p>
      <p style={{ margin: '0' }}>
        The first two chapters are free. One purchase unlocks the full game, shared with your family
        through Family Sharing. No ads, no tracking, no subscriptions.
      </p>
    </Panel>

    <p style={{ "font-size": '1.15em', "font-weight": 'bold' }}>
      {APP_STORE_URL
        ? <a href={APP_STORE_URL} style={link}>Download on the App Store</a>
        : 'Coming soon to the App Store.'}
    </p>

    <div style={{ display: 'flex', gap: '12px', "overflow-x": 'auto', padding: '4px 0 12px 0' }}>
      <For each={screenshots}>{(s) => (
        <img src={`${ASSETS}/${s.file}`} alt={s.alt} loading="lazy"
          style={{ width: '220px', "flex-shrink": '0', "border-radius": '18px' }} />
      )}</For>
    </div>

    <p>
      <A href="/event-horizon-buffet/support" style={link}>Support</A>
      {' · '}
      <A href="/event-horizon-buffet/privacy" style={link}>Privacy Policy</A>
      {' · '}
      <Email />
    </p>
  </div>
);

export const EventHorizonBuffetSupport = () => (
  <Page title="Event Horizon Buffet: Support">
    <p>Need help? Email <Email /> and I'll get back to you.</p>
    <Panel>
      <h2 style={{ "margin-top": '0' }}>Restoring the full game</h2>
      <p style={{ "margin-bottom": '0' }}>
        On a new or reset device, open Settings (the gear on the title screen), tap <b>Unlock the
        Full Game</b>, answer the grown-ups' question and tap <b>Restore Purchases</b>. Family members
        in your Family Sharing group get the full game too.
      </p>
    </Panel>
    <Panel>
      <h2 style={{ "margin-top": '0' }}>Redeeming a code</h2>
      <p style={{ "margin-bottom": '0' }}>
        If you were given a code, open Settings, tap <b>Unlock the Full Game</b>, answer the grown-ups'
        question and tap <b>Redeem Code</b>. You can also redeem it in the App Store app: tap your
        picture, then <b>Redeem Gift Card or Code</b>.
      </p>
    </Panel>
    <Panel>
      <h2 style={{ "margin-top": '0' }}>Progress on a new phone</h2>
      <p style={{ "margin-bottom": '0' }}>
        Progress syncs through iCloud. Sign in to the same Apple Account with iCloud turned on, and
        your players come back.
      </p>
    </Panel>
  </Page>
);

export const EventHorizonBuffetPrivacy = () => (
  <Page title="Event Horizon Buffet: Privacy Policy">
    <p>Last updated: December 4, 2026</p>
    <p>
      Event Horizon Buffet is a game for children and families. It doesn't collect, store or share
      any personal information. There are no ads, no analytics, no tracking and no accounts.
    </p>
    <h2>What stays on your device</h2>
    <p>
      Player names, pictures, stars, facts found and settings are saved on the device. If iCloud is
      turned on, the game also saves this progress to your own iCloud account so it appears on your
      other devices. Apple stores that data for you; I never receive it.
    </p>
    <h2>Purchases</h2>
    <p>
      The full game is an in-app purchase handled entirely by Apple. I don't see payment details or
      who bought it. Purchases sit behind a parental gate.
    </p>
    <h2>Children</h2>
    <p>
      The game is made for children. Because it collects no personal information, it collects none
      from children. It has no links out of the app, no chat and no way to contact anyone.
    </p>
    <h2>Changes</h2>
    <p>If this policy ever changes, the new version will be posted here with a new date.</p>
    <h2>Contact</h2>
    <p>Questions? Email <Email />.</p>
  </Page>
);
