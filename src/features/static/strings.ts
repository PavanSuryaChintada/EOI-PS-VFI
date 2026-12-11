import { defineStrings } from '../../shared/i18n'

// Each page: title, lede, then sections in reading order. A section has a title and optional
// paragraphs (body), a bullet list (list) and paragraphs after the list (after).
export const strings = defineStrings({
  en: {
    lastUpdated: 'Last updated: {date}',
    onThisPage: 'On this page',
    accessibility: {
      title: 'Accessibility statement',
      lede: 'How accessible this website is, what we have done, and how to tell us about a problem.',
      sections: {
        scope: {
          title: 'About this statement',
          body: [
            'This statement covers Welcome Newbie, a prototype website built for Young InnoHack 2026.',
            'We want as many people as possible to be able to use it. That includes people who use a keyboard, a screen reader or zoom, and people who are still learning Swedish or English.',
          ],
        },
        status: {
          title: 'How accessible the website is',
          body: [
            'This website aims to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA.',
            'It has not yet been checked by an independent expert, so we do not claim that it fully meets the standard.',
          ],
        },
        done: {
          title: 'What we have done',
          list: [
            'You can use every page with a keyboard. A link that skips to the main content comes first, and focus is always visible.',
            'Pages use headings in order, landmarks and labelled form fields, so screen readers can find their way.',
            'Text and controls have a colour contrast of at least 4.5 to 1. Colour is never the only way we show meaning.',
            'The Reading options panel lets you choose larger text, wider line spacing, high contrast and reduced motion. Your choices are saved in your browser.',
            'The whole website is in English, Swedish and Hindi. You can switch language at the top of every page.',
            'We write in plain language with short sentences, and we explain Swedish terms the first time we use them.',
            'Pages are designed to work on screens from 320 pixels wide and when you zoom to 200 percent.',
          ],
        },
        testing: {
          title: 'How we test',
          list: [
            'Automated checks with axe, an accessibility testing tool, on the main pages.',
            'Manual checks using only the keyboard.',
            'Checks at phone, tablet and desktop screen widths.',
          ],
        },
        limits: {
          title: 'Known limitations',
          list: [
            'This is a prototype. Some pages may change or have problems we have not found yet.',
            'No independent expert has audited the website yet.',
            'Many official pages we link to are on other websites. Some are only in Swedish, and we cannot change how accessible they are.',
            'The Swedish and Hindi texts have not yet been reviewed by professional translators.',
          ],
        },
        report: {
          title: 'Tell us about a problem',
          body: [
            'If something on this website does not work for you, please tell us which page it is and what went wrong.',
            'You can use "Report an issue" on an information page. The Contact page lists other ways to reach us.',
          ],
        },
      },
    },
    privacy: {
      title: 'Privacy notice',
      lede: 'What personal data this website stores, why, who can see it, and how you can download or delete it.',
      sections: {
        summary: {
          title: 'In short',
          list: [
            'We store only what the features need.',
            'We never ask for your personnummer (Swedish personal identity number), passport number or immigration documents.',
            'You can download all your data and delete your account at any time on your Account page.',
            'We do not use tracking cookies, advertising or AI.',
            'This is a prototype and its demo data is fictional. Please do not enter real personal details.',
          ],
        },
        responsible: {
          title: 'Who is responsible',
          body: [
            'Welcome Newbie is a prototype built by a hackathon team for the Embassy of India (Sweden) innovation challenge at Young InnoHack 2026. The team is responsible for the data stored in it.',
            'The Embassy of India, Swedish authorities and municipalities do not run this website and cannot see your data.',
          ],
        },
        collect: {
          title: 'What we store and why',
          list: [
            'Your email address and password, so you can sign in. The password is stored only in scrambled (hashed) form.',
            'An optional display name, shown on your posts and questions.',
            'Your situation, the stage of your move, your municipality and your language, to build your checklist and show the website in your language.',
            'Your checklist progress and saved information, so you can come back to them.',
            'Your event registrations, check-ins, feedback, questions and poll votes, so you can take part in events.',
            'Your group memberships and posts, so you can take part in groups.',
            'Your choice about connecting with other attendees.',
            'Notifications to you in the app, such as event reminders.',
            'Reports you send about content, so administrators can review them.',
            'If you apply to be an organiser: the name, type, website and description of your organisation.',
          ],
        },
        never: {
          title: 'What we never ask for',
          body: [
            'We never ask for, store or show your personnummer, passport number or immigration documents.',
            'Please do not type them into posts, questions, feedback or reports either. If someone does, administrators can hide the content.',
          ],
        },
        access: {
          title: 'Who can see your data',
          list: [
            'You can see all of your own data.',
            'The organiser of an event you register for sees your display name, your registration and whether you checked in. They see feedback only as totals, and a comment only if you allow anonymous use, without your name.',
            'Other attendees of an event see your display name and situation only if both of you agreed to connect for that event.',
            'Members of a group see your posts in it with your display name. Attendees of an event see your questions with your display name.',
            'Administrators do not see your profile. Their dashboards show totals only. They see content that someone has reported, so they can moderate it.',
            'A super administrator can see the list of accounts (email address, display name, role and dates) to manage roles.',
            'Nobody else. We do not sell or share your data.',
          ],
        },
        invitations: {
          title: 'Role invitations',
          body: [
            'Administrators can invite a person by email to become an organiser or a content administrator. A super administrator can invite people to any role.',
            'An invitation stores the invited email address, the role, an optional note, who invited and when. It expires after 14 days. The person must sign in with that email address to accept it.',
            'The invitation email is sent from the inviter’s own email program, not by this website.',
          ],
        },
        decisions: {
          title: 'No automated decisions',
          body: [
            'We do not use AI. Your checklist is built from fixed rules based on your situation, stage and municipality.',
            'The website never decides whether a rule applies to you. The official source does.',
          ],
        },
        storage: {
          title: 'Where your data is stored',
          body: [
            'Your data is stored with Supabase, which provides our database and sign-in service.',
            'The prototype database is hosted in Supabase’s ap-southeast-2 region (Sydney, Australia) and holds fictional demo data only. A pilot with real users would use an EU region in Stockholm, Sweden.',
          ],
        },
        browser: {
          title: 'What is stored in your browser',
          body: [
            'Your language and Reading options are saved only in your browser.',
            'Choices you make before you create an account are also saved in your browser. They are copied to your profile when you sign in.',
            'When you sign in, a sign-in token is saved in your browser. It is removed when you sign out.',
            'We do not use tracking cookies, analytics or advertising.',
          ],
        },
        retention: {
          title: 'How long we keep your data',
          body: [
            'We keep your data until you delete your account. The demo database may also be reset at any time.',
            'When you delete your account, your personal data is deleted straight away. Reports you sent and records of administrative changes stay, without your name. We have not yet set a time limit for these.',
            'Organisations you created stay on the platform, and an administrator can give them a new owner.',
          ],
        },
        rights: {
          title: 'Your rights',
          body: ['We built this prototype to follow the principles of the EU General Data Protection Regulation (GDPR). You can:'],
          list: [
            'see and correct your details on your Account page',
            'download all your data as a file on your Account page',
            'delete your account and your personal data on your Account page',
            'ask us about your data through the Contact page.',
          ],
        },
      },
    },
    terms: {
      title: 'Terms of use',
      lede: 'The rules for using this prototype, for everyone and for event organisers.',
      sections: {
        about: {
          title: 'About this website',
          body: [
            'Welcome Newbie is a prototype built for Young InnoHack 2026. All demo data is fictional.',
            'Features may change, and the demo data may be reset at any time.',
          ],
        },
        advice: {
          title: 'Not official advice',
          body: [
            'We summarise information from official sources and link to them. The official page is always the authority. Check it before you act.',
            'Rules often depend on your personal situation. This website never decides whether something applies to you.',
          ],
        },
        endorsement: {
          title: 'No endorsement',
          body: [
            'This website is an independent prototype. It is not run, approved or endorsed by the Embassy of India, any Swedish authority or any municipality.',
            'We name authorities only to show where information comes from. We do not use their logos or emblems.',
          ],
        },
        community: {
          title: 'Rules for posts, questions and events',
          body: ['When you write anything on this website:'],
          list: [
            'Be respectful. No harassment, hate or threats.',
            'No scams, and no requests for money or bank details.',
            'Do not share personal identity numbers, passport numbers or photos of documents, your own or anyone else’s.',
            'Do not present your own advice as official information.',
            'Use "Report" if you see something that breaks these rules.',
          ],
        },
        organisers: {
          title: 'Rules for organisers',
          list: [
            'Give true information about your organisation and your events.',
            'Do not present yourself as an embassy, authority or municipality unless you are one.',
            'The Verified label means an administrator checked your organisation. It does not mean we endorse your events.',
            'Events are reviewed before they are published. Paid tickets are sold only on your own website.',
          ],
        },
        enforcement: {
          title: 'What we can do',
          body: [
            'We may hide or remove content, reject events and remove organiser status when the rules are broken.',
            'We may update these terms. The date at the top of this page shows the latest version.',
          ],
        },
      },
    },
    sources: {
      title: 'Sources and last-checked policy',
      lede: 'How we choose information, how we label it, and how we keep it up to date.',
      sections: {
        choose: {
          title: 'How we choose information',
          body: ['We use official sources first:'],
          list: [
            'Swedish government agencies, such as Skatteverket (the Swedish Tax Agency) and Migrationsverket (the Swedish Migration Agency)',
            'the municipality, such as Västerås stad',
            'the region, and 1177 for healthcare',
            'universities',
            'the Embassy of India in Stockholm.',
          ],
          after: [
            'We only show facts from official pages we have opened and read. Sources we could not check stay out until someone checks them.',
            'Community sources, such as local associations and groups, can be useful too. We always label them.',
          ],
        },
        labels: {
          title: 'Official and Community labels',
          list: [
            'Official: published by a government agency, municipality, region, public university or embassy.',
            'Community: written by an association, group or organiser. It can share useful experience, but it is not official advice.',
          ],
          after: ['Every information page shows the source name, the publisher, a direct link and the last-checked date.'],
        },
        checked: {
          title: 'What "last checked" means',
          body: [
            '"Last checked" is the date an administrator last opened the official page and confirmed that our summary still matches it. It is not the date the official page changed.',
            'If a source has not been checked for more than {days} days, the page shows a "May be out of date" label and asks you to check the official page before you act. Administrators set this period.',
            'Our summaries in English, Swedish and Hindi are written by our team. If they differ from the official page, the official page is right.',
          ],
        },
        eligibility: {
          title: 'We never decide eligibility',
          body: [
            'Rules depend on your personal situation, such as your citizenship, your job or your studies.',
            'We never tell you that you are eligible. We write "Check if this applies to you" and link to the official page.',
          ],
        },
        report: {
          title: 'Report a problem with information',
          body: ['If something is wrong or out of date, use "Report an issue" on the information page. An administrator reviews every report.'],
        },
      },
    },
    contact: {
      title: 'Contact',
      lede: 'How to reach the team behind this prototype, and where to get urgent help.',
      sections: {
        emergency: {
          title: 'Emergency and health advice',
          body: ['This website cannot help in an emergency. If someone’s life is in danger, call 112. For health advice from a nurse, call 1177.'],
        },
        problem: {
          title: 'Report a problem on a page',
          body: ['Use "Report an issue" on any information page, or "Report" on an event, question or post. Administrators review every report.'],
        },
        team: {
          title: 'Contact the team',
          body: [
            'This website is a prototype for Young InnoHack 2026. To give feedback or ask about it, talk to the team at the Young InnoHack event.',
            'To download or delete your data, use your Account page. If that does not work, contact the team.',
          ],
        },
        embassy: {
          title: 'Embassy of India in Stockholm',
          body: [
            'This website is not run by the embassy and cannot answer consular questions, such as passports, visas or OCI cards.',
            'The embassy’s own contact details are on its official website:',
          ],
        },
      },
      embassyLink: 'Consular enquiries, Embassy of India, Stockholm',
    },
    links: {
      contact: 'Go to the Contact page',
      account: 'Go to your Account page',
    },
    notFound: {
      title: 'Page not found',
      lede: 'We could not find that page. Check the address, or go to one of these pages.',
    },
  },
  sv: {
    lastUpdated: 'Senast uppdaterad: {date}',
    onThisPage: 'På den här sidan',
    accessibility: {
      title: 'Tillgänglighetsredogörelse',
      lede: 'Hur tillgänglig webbplatsen är, vad vi har gjort och hur du kan berätta om ett problem.',
      sections: {
        scope: {
          title: 'Om redogörelsen',
          body: [
            'Den här redogörelsen gäller Welcome Newbie, en prototyp som har byggts för Young InnoHack 2026.',
            'Vi vill att så många som möjligt ska kunna använda webbplatsen. Det gäller också dig som använder tangentbord, skärmläsare eller förstoring, och dig som fortfarande lär dig svenska eller engelska.',
          ],
        },
        status: {
          title: 'Hur tillgänglig webbplatsen är',
          body: [
            'Målet är att webbplatsen ska uppfylla riktlinjerna för tillgängligt webbinnehåll (WCAG) 2.2 på nivå AA.',
            'Den har ännu inte granskats av en oberoende expert. Därför påstår vi inte att den helt uppfyller kraven.',
          ],
        },
        done: {
          title: 'Det här har vi gjort',
          list: [
            'Du kan använda alla sidor med tangentbordet. Först kommer en länk som hoppar till huvudinnehållet, och fokus syns alltid.',
            'Sidorna har rubriker i rätt ordning, landmärken och fält med etiketter, så att skärmläsare hittar rätt.',
            'Text och knappar har en färgkontrast på minst 4,5 till 1. Vi visar aldrig något bara med färg.',
            'I panelen Läsinställningar kan du välja större text, större radavstånd, hög kontrast och mindre rörelse. Dina val sparas i webbläsaren.',
            'Hela webbplatsen finns på engelska, svenska och hindi. Du kan byta språk högst upp på varje sida.',
            'Vi skriver enkelt med korta meningar och förklarar svenska myndighetsord första gången vi använder dem.',
            'Sidorna är gjorda för att fungera på skärmar från 320 pixlar breda och när du förstorar till 200 procent.',
          ],
        },
        testing: {
          title: 'Så testar vi',
          list: [
            'Automatiska kontroller med axe, ett verktyg för tillgänglighetstester, på de viktigaste sidorna.',
            'Manuella kontroller med bara tangentbordet.',
            'Kontroller i skärmbredder för mobil, surfplatta och dator.',
          ],
        },
        limits: {
          title: 'Kända brister',
          list: [
            'Det här är en prototyp. Vissa sidor kan ändras eller ha problem som vi inte har hittat än.',
            'Ingen oberoende expert har granskat webbplatsen än.',
            'Många officiella sidor som vi länkar till finns på andra webbplatser. Vissa finns bara på svenska, och vi kan inte påverka hur tillgängliga de är.',
            'Texterna på svenska och hindi har ännu inte granskats av professionella översättare.',
          ],
        },
        report: {
          title: 'Berätta om ett problem',
          body: [
            'Om något på webbplatsen inte fungerar för dig vill vi gärna veta vilken sida det gäller och vad som gick fel.',
            'Du kan använda ”Rapportera ett fel” på en informationssida. På sidan Kontakt finns fler sätt att nå oss.',
          ],
        },
      },
    },
    privacy: {
      title: 'Integritetsmeddelande',
      lede: 'Vilka personuppgifter webbplatsen sparar, varför, vem som kan se dem och hur du laddar ner eller tar bort dem.',
      sections: {
        summary: {
          title: 'Kort sagt',
          list: [
            'Vi sparar bara det som funktionerna behöver.',
            'Vi frågar aldrig efter ditt personnummer, passnummer eller migrationshandlingar.',
            'Du kan när som helst ladda ner alla dina data och ta bort ditt konto på sidan Konto.',
            'Vi använder inga spårningskakor, ingen reklam och ingen AI.',
            'Det här är en prototyp och demodata är påhittade. Skriv inte in riktiga personuppgifter.',
          ],
        },
        responsible: {
          title: 'Vem som är ansvarig',
          body: [
            'Welcome Newbie är en prototyp som ett hackathonlag har byggt för Indiens ambassad i Sveriges innovationsutmaning på Young InnoHack 2026. Laget ansvarar för de uppgifter som sparas här.',
            'Indiens ambassad, svenska myndigheter och kommuner driver inte webbplatsen och kan inte se dina uppgifter.',
          ],
        },
        collect: {
          title: 'Vad vi sparar och varför',
          list: [
            'Din e-postadress och ditt lösenord, så att du kan logga in. Lösenordet sparas bara i krypterad form (hash).',
            'Ett frivilligt visningsnamn som visas på dina inlägg och frågor.',
            'Din situation, var du är i flytten, din kommun och ditt språk, för att skapa din checklista och visa webbplatsen på ditt språk.',
            'Dina framsteg i checklistan och din sparade information, så att du kan komma tillbaka till dem.',
            'Dina anmälningar till evenemang, incheckningar, din feedback, dina frågor och röster i omröstningar, så att du kan delta i evenemang.',
            'Ditt medlemskap i grupper och dina inlägg, så att du kan delta i grupper.',
            'Ditt val om kontakt med andra deltagare.',
            'Aviseringar till dig i appen, till exempel påminnelser om evenemang.',
            'Anmälningar som du skickar om innehåll, så att administratörer kan granska dem.',
            'Om du ansöker om att bli arrangör: din organisations namn, typ, webbplats och beskrivning.',
          ],
        },
        never: {
          title: 'Det här frågar vi aldrig efter',
          body: [
            'Vi frågar aldrig efter, sparar eller visar ditt personnummer, passnummer eller migrationshandlingar.',
            'Skriv inte heller in dem i inlägg, frågor, feedback eller anmälningar. Om någon gör det kan administratörer dölja innehållet.',
          ],
        },
        access: {
          title: 'Vem som kan se dina uppgifter',
          list: [
            'Du kan se alla dina egna uppgifter.',
            'Arrangören av ett evenemang som du anmäler dig till ser ditt visningsnamn, din anmälan och om du har checkat in. Arrangören ser feedback bara som summor, och en kommentar bara om du tillåter att den används anonymt, utan ditt namn.',
            'Andra deltagare på ett evenemang ser ditt visningsnamn och din situation bara om ni båda har sagt ja till kontakt på det evenemanget.',
            'Medlemmar i en grupp ser dina inlägg där med ditt visningsnamn. Deltagare på ett evenemang ser dina frågor med ditt visningsnamn.',
            'Administratörer ser inte din profil. Deras översikter visar bara summor. De ser innehåll som någon har anmält, så att de kan moderera det.',
            'En superadministratör kan se listan över konton (e-postadress, visningsnamn, roll och datum) för att hantera roller.',
            'Ingen annan. Vi säljer inte och delar inte dina uppgifter.',
          ],
        },
        invitations: {
          title: 'Inbjudningar till roller',
          body: [
            'Administratörer kan bjuda in en person via e-post att bli arrangör eller innehållsadministratör. En superadministratör kan bjuda in till alla roller.',
            'En inbjudan sparar den inbjudna e-postadressen, rollen, en frivillig kommentar, vem som bjöd in och när. Den slutar gälla efter 14 dagar. Personen måste logga in med den e-postadressen för att tacka ja.',
            'Mejlet med inbjudan skickas från den som bjuder in, i hens eget e-postprogram, inte från webbplatsen.',
          ],
        },
        decisions: {
          title: 'Inga automatiska beslut',
          body: [
            'Vi använder ingen AI. Din checklista skapas med fasta regler utifrån din situation, var du är i flytten och din kommun.',
            'Webbplatsen bestämmer aldrig om en regel gäller dig. Det gör den officiella källan.',
          ],
        },
        storage: {
          title: 'Var dina uppgifter sparas',
          body: [
            'Dina uppgifter sparas hos Supabase, som står för vår databas och inloggning.',
            'Prototypens databas finns i Supabase-regionen ap-southeast-2 (Sydney, Australien) och innehåller bara påhittade demodata. En pilot med riktiga användare skulle använda en EU-region i Stockholm.',
          ],
        },
        browser: {
          title: 'Vad som sparas i din webbläsare',
          body: [
            'Ditt språk och dina läsinställningar sparas bara i din webbläsare.',
            'Val som du gör innan du skapar ett konto sparas också i webbläsaren. De kopieras till din profil när du loggar in.',
            'När du loggar in sparas en inloggningstoken i webbläsaren. Den tas bort när du loggar ut.',
            'Vi använder inga spårningskakor, ingen analys och ingen reklam.',
          ],
        },
        retention: {
          title: 'Hur länge vi sparar dina uppgifter',
          body: [
            'Vi sparar dina uppgifter tills du tar bort ditt konto. Demodatabasen kan också återställas när som helst.',
            'När du tar bort ditt konto raderas dina personuppgifter direkt. Anmälningar som du har skickat och loggar över administrativa ändringar finns kvar, utan ditt namn. Vi har ännu inte bestämt hur länge de sparas.',
            'Organisationer som du har skapat finns kvar, och en administratör kan ge dem en ny ägare.',
          ],
        },
        rights: {
          title: 'Dina rättigheter',
          body: ['Vi har byggt prototypen för att följa principerna i EU:s dataskyddsförordning (GDPR). Du kan:'],
          list: [
            'se och rätta dina uppgifter på sidan Konto',
            'ladda ner alla dina data som en fil på sidan Konto',
            'ta bort ditt konto och dina personuppgifter på sidan Konto',
            'fråga oss om dina uppgifter via sidan Kontakt.',
          ],
        },
      },
    },
    terms: {
      title: 'Användarvillkor',
      lede: 'Reglerna för att använda prototypen, för alla och för arrangörer av evenemang.',
      sections: {
        about: {
          title: 'Om webbplatsen',
          body: [
            'Welcome Newbie är en prototyp som har byggts för Young InnoHack 2026. Alla demodata är påhittade.',
            'Funktioner kan ändras, och demodata kan återställas när som helst.',
          ],
        },
        advice: {
          title: 'Inte officiella råd',
          body: [
            'Vi sammanfattar information från officiella källor och länkar till dem. Den officiella sidan gäller alltid. Läs den innan du gör något.',
            'Regler beror ofta på din personliga situation. Webbplatsen bestämmer aldrig om något gäller dig.',
          ],
        },
        endorsement: {
          title: 'Inget officiellt stöd',
          body: [
            'Webbplatsen är en fristående prototyp. Den drivs inte, godkänns inte och stöds inte av Indiens ambassad, någon svensk myndighet eller någon kommun.',
            'Vi nämner myndigheter bara för att visa var informationen kommer ifrån. Vi använder inte deras logotyper eller emblem.',
          ],
        },
        community: {
          title: 'Regler för inlägg, frågor och evenemang',
          body: ['När du skriver något på webbplatsen:'],
          list: [
            'Var respektfull. Inga trakasserier, inget hat och inga hot.',
            'Inga bedrägerier och inga förfrågningar om pengar eller bankuppgifter.',
            'Dela inte personnummer, passnummer eller bilder på dokument, varken dina egna eller någon annans.',
            'Framställ inte dina egna råd som officiell information.',
            'Använd ”Anmäl” om du ser något som bryter mot reglerna.',
          ],
        },
        organisers: {
          title: 'Regler för arrangörer',
          list: [
            'Ge sanna uppgifter om din organisation och dina evenemang.',
            'Utge dig inte för att vara en ambassad, myndighet eller kommun om du inte är det.',
            'Märkningen Verifierad betyder att en administratör har kontrollerat din organisation. Den betyder inte att vi står bakom dina evenemang.',
            'Evenemang granskas innan de publiceras. Biljetter som kostar pengar säljs bara på din egen webbplats.',
          ],
        },
        enforcement: {
          title: 'Vad vi kan göra',
          body: [
            'Vi kan dölja eller ta bort innehåll, avslå evenemang och ta bort arrangörsstatus när någon bryter mot reglerna.',
            'Vi kan uppdatera villkoren. Datumet högst upp på sidan visar den senaste versionen.',
          ],
        },
      },
    },
    sources: {
      title: 'Källor och hur vi kontrollerar dem',
      lede: 'Hur vi väljer information, hur vi märker den och hur vi håller den aktuell.',
      sections: {
        choose: {
          title: 'Hur vi väljer information',
          body: ['Vi använder officiella källor i första hand:'],
          list: [
            'svenska myndigheter, till exempel Skatteverket och Migrationsverket',
            'kommunen, till exempel Västerås stad',
            'regionen, och 1177 för vård',
            'universitet och högskolor',
            'Indiens ambassad i Stockholm.',
          ],
          after: [
            'Vi visar bara fakta från officiella sidor som vi har öppnat och läst. Källor som vi inte har kunnat kontrollera visas inte förrän någon har kontrollerat dem.',
            'Källor från civilsamhället, till exempel föreningar och grupper, kan också vara till hjälp. Vi märker alltid ut dem.',
          ],
        },
        labels: {
          title: 'Märkningarna Officiell och Community',
          list: [
            'Officiell: publicerad av en myndighet, kommun, region, ett offentligt lärosäte eller en ambassad.',
            'Community: skriven av en förening, grupp eller arrangör. Den kan dela nyttiga erfarenheter, men är inte officiella råd.',
          ],
          after: ['Varje informationssida visar källans namn, utgivaren, en direktlänk och datumet då källan senast kontrollerades.'],
        },
        checked: {
          title: 'Vad ”senast kontrollerad” betyder',
          body: [
            '”Senast kontrollerad” är datumet då en administratör senast öppnade den officiella sidan och såg att vår sammanfattning fortfarande stämmer. Det är inte datumet då den officiella sidan ändrades.',
            'Om en källa inte har kontrollerats på mer än {days} dagar visar sidan märkningen ”Kan vara inaktuell” och ber dig läsa den officiella sidan innan du gör något. Administratörer bestämmer den här tiden.',
            'Våra sammanfattningar på engelska, svenska och hindi skrivs av vårt lag. Om de skiljer sig från den officiella sidan är det den officiella sidan som gäller.',
          ],
        },
        eligibility: {
          title: 'Vi bestämmer aldrig vad du har rätt till',
          body: [
            'Regler beror på din personliga situation, till exempel ditt medborgarskap, ditt arbete eller dina studier.',
            'Vi skriver aldrig att du har rätt till något. Vi skriver ”Kontrollera om det här gäller dig” och länkar till den officiella sidan.',
          ],
        },
        report: {
          title: 'Rapportera fel i informationen',
          body: ['Om något är fel eller gammalt kan du använda ”Rapportera ett fel” på informationssidan. En administratör går igenom varje rapport.'],
        },
      },
    },
    contact: {
      title: 'Kontakt',
      lede: 'Hur du når laget bakom prototypen, och var du får hjälp när det är bråttom.',
      sections: {
        emergency: {
          title: 'Akut hjälp och sjukvårdsrådgivning',
          body: ['Webbplatsen kan inte hjälpa till i en nödsituation. Ring 112 om någons liv är i fara. Ring 1177 för sjukvårdsrådgivning från en sjuksköterska.'],
        },
        problem: {
          title: 'Rapportera ett problem på en sida',
          body: ['Använd ”Rapportera ett fel” på en informationssida, eller ”Anmäl” på ett evenemang, en fråga eller ett inlägg. Administratörer går igenom varje rapport.'],
        },
        team: {
          title: 'Kontakta laget',
          body: [
            'Webbplatsen är en prototyp för Young InnoHack 2026. Om du vill ge feedback eller fråga om den kan du prata med laget på Young InnoHack.',
            'Använd sidan Konto för att ladda ner eller ta bort dina data. Kontakta laget om det inte fungerar.',
          ],
        },
        embassy: {
          title: 'Indiens ambassad i Stockholm',
          body: [
            'Webbplatsen drivs inte av ambassaden och kan inte svara på konsulära frågor, till exempel om pass, visum eller OCI-kort.',
            'Ambassadens egna kontaktuppgifter finns på dess officiella webbplats:',
          ],
        },
      },
      embassyLink: 'Konsulära frågor, Indiens ambassad i Stockholm (på engelska)',
    },
    links: {
      contact: 'Gå till sidan Kontakt',
      account: 'Gå till sidan Konto',
    },
    notFound: {
      title: 'Sidan finns inte',
      lede: 'Vi hittade inte sidan. Kontrollera adressen eller gå till någon av de här sidorna.',
    },
  },
  hi: {
    lastUpdated: 'आख़िरी बार अपडेट: {date}',
    onThisPage: 'इस पेज पर',
    accessibility: {
      title: 'सुलभता विवरण',
      lede: 'यह वेबसाइट कितनी सुलभ है, हमने क्या किया है, और किसी समस्या के बारे में हमें कैसे बताएँ।',
      sections: {
        scope: {
          title: 'इस विवरण के बारे में',
          body: [
            'यह विवरण Welcome Newbie के बारे में है। यह Young InnoHack 2026 के लिए बनाई गई एक प्रोटोटाइप वेबसाइट है।',
            'हम चाहते हैं कि ज़्यादा से ज़्यादा लोग इसे इस्तेमाल कर सकें। इसमें वे लोग भी शामिल हैं जो कीबोर्ड, स्क्रीन रीडर या ज़ूम इस्तेमाल करते हैं, और जो अभी स्वीडिश या अंग्रेज़ी सीख रहे हैं।',
          ],
        },
        status: {
          title: 'वेबसाइट कितनी सुलभ है',
          body: [
            'इस वेबसाइट का लक्ष्य Web Content Accessibility Guidelines (WCAG) 2.2 के AA स्तर को पूरा करना है।',
            'किसी स्वतंत्र विशेषज्ञ ने अभी तक इसकी जाँच नहीं की है। इसलिए हम यह दावा नहीं करते कि यह पूरी तरह इस मानक को पूरा करती है।',
          ],
        },
        done: {
          title: 'हमने क्या किया है',
          list: [
            'आप हर पेज कीबोर्ड से इस्तेमाल कर सकते हैं। सबसे पहले मुख्य सामग्री पर जाने का लिंक आता है, और फ़ोकस हमेशा दिखता है।',
            'पेजों में सही क्रम में शीर्षक, लैंडमार्क और लेबल वाले फ़ॉर्म फ़ील्ड हैं, ताकि स्क्रीन रीडर आसानी से रास्ता ढूँढ सकें।',
            'टेक्स्ट और बटनों का कलर कंट्रास्ट कम से कम 4.5:1 है। हम कोई भी बात सिर्फ़ रंग से नहीं दिखाते।',
            '"पढ़ने के विकल्प" पैनल में आप बड़े अक्षर, पंक्तियों के बीच ज़्यादा दूरी, ज़्यादा कंट्रास्ट और कम एनिमेशन चुन सकते हैं। आपकी पसंद आपके ब्राउज़र में सेव रहती है।',
            'पूरी वेबसाइट अंग्रेज़ी, स्वीडिश और हिन्दी में है। आप हर पेज के ऊपर भाषा बदल सकते हैं।',
            'हम आसान भाषा और छोटे वाक्यों में लिखते हैं, और स्वीडिश शब्दों को पहली बार इस्तेमाल करते समय समझाते हैं।',
            'पेज 320 पिक्सल चौड़ी स्क्रीन पर और 200 प्रतिशत ज़ूम पर भी काम करने के लिए बनाए गए हैं।',
          ],
        },
        testing: {
          title: 'हम कैसे जाँच करते हैं',
          list: [
            'मुख्य पेजों पर axe नाम के टूल से अपने-आप होने वाली सुलभता जाँच।',
            'सिर्फ़ कीबोर्ड से हाथ से जाँच।',
            'फ़ोन, टैबलेट और कंप्यूटर की स्क्रीन की चौड़ाई पर जाँच।',
          ],
        },
        limits: {
          title: 'जानी हुई कमियाँ',
          list: [
            'यह एक प्रोटोटाइप है। कुछ पेज बदल सकते हैं, या उनमें ऐसी समस्याएँ हो सकती हैं जो हमें अभी तक नहीं मिलीं।',
            'किसी स्वतंत्र विशेषज्ञ ने अभी तक वेबसाइट का ऑडिट नहीं किया है।',
            'हम जिन आधिकारिक पेजों का लिंक देते हैं, उनमें से कई दूसरी वेबसाइटों पर हैं। कुछ सिर्फ़ स्वीडिश में हैं, और उनकी सुलभता हम नहीं बदल सकते।',
            'स्वीडिश और हिन्दी के टेक्स्ट की अभी तक किसी पेशेवर अनुवादक ने जाँच नहीं की है।',
          ],
        },
        report: {
          title: 'हमें समस्या बताएँ',
          body: [
            'अगर इस वेबसाइट पर कुछ आपके लिए काम नहीं करता, तो हमें बताएँ कि कौन-सा पेज है और क्या गड़बड़ हुई।',
            'आप किसी जानकारी वाले पेज पर "गलती बताएँ" इस्तेमाल कर सकते हैं। हमसे संपर्क के दूसरे तरीके "संपर्क" पेज पर हैं।',
          ],
        },
      },
    },
    privacy: {
      title: 'गोपनीयता सूचना',
      lede: 'यह वेबसाइट कौन-सा निजी डेटा सेव करती है, क्यों, उसे कौन देख सकता है, और आप उसे कैसे डाउनलोड करें या हटाएँ।',
      sections: {
        summary: {
          title: 'संक्षेप में',
          list: [
            'हम सिर्फ़ वही सेव करते हैं जो सुविधाओं के लिए ज़रूरी है।',
            'हम कभी आपका personnummer (स्वीडन का व्यक्तिगत पहचान नंबर), पासपोर्ट नंबर या इमिग्रेशन दस्तावेज़ नहीं माँगते।',
            'आप "खाता" पेज पर कभी भी अपना सारा डेटा डाउनलोड कर सकते हैं और अपना खाता हटा सकते हैं।',
            'हम ट्रैकिंग कुकीज़, विज्ञापन या AI का इस्तेमाल नहीं करते।',
            'यह एक प्रोटोटाइप है और इसका डेमो डेटा काल्पनिक है। कृपया असली निजी जानकारी न डालें।',
          ],
        },
        responsible: {
          title: 'ज़िम्मेदार कौन है',
          body: [
            'Welcome Newbie एक प्रोटोटाइप है। इसे एक हैकाथॉन टीम ने Young InnoHack 2026 में भारतीय दूतावास (स्वीडन) की इनोवेशन चुनौती के लिए बनाया है। इसमें सेव डेटा की ज़िम्मेदारी इसी टीम की है।',
            'भारतीय दूतावास, स्वीडन की सरकारी संस्थाएँ और नगरपालिकाएँ यह वेबसाइट नहीं चलातीं और आपका डेटा नहीं देख सकतीं।',
          ],
        },
        collect: {
          title: 'हम क्या सेव करते हैं और क्यों',
          list: [
            'आपका ईमेल पता और पासवर्ड, ताकि आप साइन इन कर सकें। पासवर्ड सिर्फ़ बदले हुए (hash) रूप में सेव होता है।',
            'दिखने वाला नाम (ज़रूरी नहीं), जो आपकी पोस्ट और सवालों पर दिखता है।',
            'आपकी स्थिति, आप अपने सफ़र में कहाँ हैं, आपकी नगरपालिका और भाषा, ताकि आपकी चेकलिस्ट बने और वेबसाइट आपकी भाषा में दिखे।',
            'चेकलिस्ट की आपकी प्रगति और सेव की गई जानकारी, ताकि आप बाद में उन पर लौट सकें।',
            'कार्यक्रमों के आपके रजिस्ट्रेशन, चेक-इन, फ़ीडबैक, सवाल और पोल में आपके वोट, ताकि आप कार्यक्रमों में भाग ले सकें।',
            'समूहों की आपकी सदस्यता और पोस्ट, ताकि आप समूहों में भाग ले सकें।',
            'दूसरे प्रतिभागियों से जुड़ने के बारे में आपकी पसंद।',
            'ऐप में आपको भेजी गई सूचनाएँ, जैसे कार्यक्रम के रिमाइंडर।',
            'सामग्री के बारे में आपकी भेजी शिकायतें, ताकि एडमिन उन्हें देख सकें।',
            'अगर आप आयोजक बनने के लिए आवेदन करते हैं: आपकी संस्था का नाम, प्रकार, वेबसाइट और विवरण।',
          ],
        },
        never: {
          title: 'हम क्या कभी नहीं माँगते',
          body: [
            'हम कभी आपका personnummer, पासपोर्ट नंबर या इमिग्रेशन दस्तावेज़ नहीं माँगते, सेव नहीं करते और नहीं दिखाते।',
            'कृपया इन्हें पोस्ट, सवाल, फ़ीडबैक या शिकायत में भी न लिखें। अगर कोई लिखता है, तो एडमिन उस सामग्री को छिपा सकते हैं।',
          ],
        },
        access: {
          title: 'आपका डेटा कौन देख सकता है',
          list: [
            'आप अपना सारा डेटा देख सकते हैं।',
            'जिस कार्यक्रम के लिए आप रजिस्टर करते हैं, उसका आयोजक आपका दिखने वाला नाम, आपका रजिस्ट्रेशन और चेक-इन देखता है। आयोजक फ़ीडबैक सिर्फ़ कुल संख्या में देखता है, और कोई टिप्पणी तभी देखता है जब आप उसे बिना नाम के इस्तेमाल करने की अनुमति दें।',
            'किसी कार्यक्रम के दूसरे प्रतिभागी आपका दिखने वाला नाम और स्थिति तभी देखते हैं जब आप दोनों ने उस कार्यक्रम के लिए जुड़ने को हाँ कहा हो।',
            'समूह के सदस्य उस समूह में आपकी पोस्ट आपके दिखने वाले नाम के साथ देखते हैं। कार्यक्रम के प्रतिभागी आपके सवाल आपके दिखने वाले नाम के साथ देखते हैं।',
            'एडमिन आपकी प्रोफ़ाइल नहीं देखते। उनके डैशबोर्ड पर सिर्फ़ कुल संख्याएँ दिखती हैं। वे वही सामग्री देखते हैं जिसकी किसी ने शिकायत की है, ताकि वे उसकी जाँच कर सकें।',
            'सुपर एडमिन रोल संभालने के लिए खातों की सूची (ईमेल पता, दिखने वाला नाम, रोल और तारीख़ें) देख सकता है।',
            'और कोई नहीं। हम आपका डेटा न बेचते हैं, न किसी के साथ साझा करते हैं।',
          ],
        },
        invitations: {
          title: 'रोल के लिए निमंत्रण',
          body: [
            'एडमिन किसी व्यक्ति को ईमेल से आयोजक या कंटेंट एडमिन बनने का निमंत्रण दे सकते हैं। सुपर एडमिन किसी भी रोल के लिए निमंत्रण दे सकता है।',
            'निमंत्रण में बुलाए गए व्यक्ति का ईमेल पता, रोल, एक वैकल्पिक नोट, निमंत्रण किसने और कब भेजा, यह सेव होता है। यह 14 दिन बाद ख़त्म हो जाता है। स्वीकार करने के लिए व्यक्ति को उसी ईमेल पते से साइन इन करना होता है।',
            'निमंत्रण का ईमेल भेजने वाले के अपने ईमेल प्रोग्राम से जाता है, इस वेबसाइट से नहीं।',
          ],
        },
        decisions: {
          title: 'कोई स्वचालित फ़ैसला नहीं',
          body: [
            'हम AI का इस्तेमाल नहीं करते। आपकी चेकलिस्ट आपकी स्थिति, सफ़र के चरण और नगरपालिका पर आधारित तय नियमों से बनती है।',
            'वेबसाइट कभी तय नहीं करती कि कोई नियम आप पर लागू होता है या नहीं। यह आधिकारिक स्रोत तय करता है।',
          ],
        },
        storage: {
          title: 'आपका डेटा कहाँ सेव होता है',
          body: [
            'आपका डेटा Supabase के पास सेव होता है, जो हमारा डेटाबेस और साइन-इन सेवा देता है।',
            'प्रोटोटाइप का डेटाबेस Supabase के ap-southeast-2 क्षेत्र (Sydney, ऑस्ट्रेलिया) में है और उसमें सिर्फ़ काल्पनिक डेमो डेटा है। असली उपयोगकर्ताओं वाले पायलट में स्टॉकहोम, स्वीडन का EU क्षेत्र इस्तेमाल होगा।',
          ],
        },
        browser: {
          title: 'आपके ब्राउज़र में क्या सेव होता है',
          body: [
            'आपकी भाषा और पढ़ने के विकल्प सिर्फ़ आपके ब्राउज़र में सेव होते हैं।',
            'खाता बनाने से पहले आप जो चुनते हैं, वह भी आपके ब्राउज़र में सेव होता है। साइन इन करने पर वह आपकी प्रोफ़ाइल में कॉपी हो जाता है।',
            'साइन इन करने पर आपके ब्राउज़र में एक साइन-इन टोकन सेव होता है। साइन आउट करने पर वह हट जाता है।',
            'हम ट्रैकिंग कुकीज़, एनालिटिक्स या विज्ञापन का इस्तेमाल नहीं करते।',
          ],
        },
        retention: {
          title: 'हम आपका डेटा कब तक रखते हैं',
          body: [
            'हम आपका डेटा तब तक रखते हैं जब तक आप अपना खाता नहीं हटाते। डेमो डेटाबेस कभी भी रीसेट भी हो सकता है।',
            'खाता हटाने पर आपका निजी डेटा तुरंत हट जाता है। आपकी भेजी शिकायतें और एडमिन के बदलावों के रिकॉर्ड आपके नाम के बिना रहते हैं। इनकी समय-सीमा हमने अभी तय नहीं की है।',
            'आपकी बनाई संस्थाएँ प्लेटफ़ॉर्म पर रहती हैं, और कोई एडमिन उन्हें नया मालिक दे सकता है।',
          ],
        },
        rights: {
          title: 'आपके अधिकार',
          body: ['हमने यह प्रोटोटाइप EU के General Data Protection Regulation (GDPR) के सिद्धांतों के अनुसार बनाया है। आप:'],
          list: [
            '"खाता" पेज पर अपनी जानकारी देख और ठीक कर सकते हैं',
            '"खाता" पेज पर अपना सारा डेटा एक फ़ाइल के रूप में डाउनलोड कर सकते हैं',
            '"खाता" पेज पर अपना खाता और निजी डेटा हटा सकते हैं',
            '"संपर्क" पेज के ज़रिए हमसे अपने डेटा के बारे में पूछ सकते हैं।',
          ],
        },
      },
    },
    terms: {
      title: 'उपयोग की शर्तें',
      lede: 'इस प्रोटोटाइप को इस्तेमाल करने के नियम, सबके लिए और कार्यक्रम आयोजकों के लिए।',
      sections: {
        about: {
          title: 'इस वेबसाइट के बारे में',
          body: [
            'Welcome Newbie, Young InnoHack 2026 के लिए बनाया गया एक प्रोटोटाइप है। सारा डेमो डेटा काल्पनिक है।',
            'सुविधाएँ बदल सकती हैं, और डेमो डेटा कभी भी रीसेट हो सकता है।',
          ],
        },
        advice: {
          title: 'यह आधिकारिक सलाह नहीं है',
          body: [
            'हम आधिकारिक स्रोतों की जानकारी का सार देते हैं और उनका लिंक देते हैं। आधिकारिक पेज की बात ही मान्य है। कुछ भी करने से पहले उसे पढ़ें।',
            'नियम अक्सर आपकी निजी स्थिति पर निर्भर करते हैं। यह वेबसाइट कभी तय नहीं करती कि कोई बात आप पर लागू होती है या नहीं।',
          ],
        },
        endorsement: {
          title: 'कोई आधिकारिक समर्थन नहीं',
          body: [
            'यह वेबसाइट एक स्वतंत्र प्रोटोटाइप है। इसे भारतीय दूतावास, स्वीडन की कोई सरकारी संस्था या कोई नगरपालिका नहीं चलाती, मंज़ूर नहीं करती और इसका समर्थन नहीं करती।',
            'हम सरकारी संस्थाओं के नाम सिर्फ़ यह बताने के लिए लेते हैं कि जानकारी कहाँ से आई है। हम उनके लोगो या प्रतीक-चिह्न इस्तेमाल नहीं करते।',
          ],
        },
        community: {
          title: 'पोस्ट, सवालों और कार्यक्रमों के नियम',
          body: ['इस वेबसाइट पर कुछ भी लिखते समय:'],
          list: [
            'सम्मान से बात करें। परेशान करना, नफ़रत फैलाना या धमकी देना मना है।',
            'धोखाधड़ी मना है। पैसे या बैंक की जानकारी न माँगें।',
            'व्यक्तिगत पहचान नंबर, पासपोर्ट नंबर या दस्तावेज़ों की फ़ोटो साझा न करें, न अपनी, न किसी और की।',
            'अपनी सलाह को आधिकारिक जानकारी बताकर न दें।',
            'अगर कुछ इन नियमों के ख़िलाफ़ दिखे, तो "शिकायत करें" इस्तेमाल करें।',
          ],
        },
        organisers: {
          title: 'आयोजकों के लिए नियम',
          list: [
            'अपनी संस्था और कार्यक्रमों के बारे में सही जानकारी दें।',
            'अगर आप दूतावास, सरकारी संस्था या नगरपालिका नहीं हैं, तो ख़ुद को ऐसा न बताएँ।',
            '"सत्यापित" लेबल का मतलब है कि किसी एडमिन ने आपकी संस्था की जाँच की है। इसका मतलब यह नहीं कि हम आपके कार्यक्रमों का समर्थन करते हैं।',
            'कार्यक्रम प्रकाशित होने से पहले उनकी समीक्षा होती है। पैसे वाले टिकट सिर्फ़ आपकी अपनी वेबसाइट पर बिकते हैं।',
          ],
        },
        enforcement: {
          title: 'हम क्या कर सकते हैं',
          body: [
            'नियम टूटने पर हम सामग्री छिपा या हटा सकते हैं, कार्यक्रम नामंज़ूर कर सकते हैं और आयोजक का दर्जा हटा सकते हैं।',
            'हम इन शर्तों को अपडेट कर सकते हैं। इस पेज के ऊपर दी गई तारीख़ सबसे नया संस्करण बताती है।',
          ],
        },
      },
    },
    sources: {
      title: 'स्रोत और जाँच की नीति',
      lede: 'हम जानकारी कैसे चुनते हैं, उस पर लेबल कैसे लगाते हैं, और उसे ताज़ा कैसे रखते हैं।',
      sections: {
        choose: {
          title: 'हम जानकारी कैसे चुनते हैं',
          body: ['हम सबसे पहले आधिकारिक स्रोत इस्तेमाल करते हैं:'],
          list: [
            'स्वीडन की सरकारी संस्थाएँ, जैसे Skatteverket (स्वीडिश टैक्स एजेंसी) और Migrationsverket (स्वीडिश माइग्रेशन एजेंसी)',
            'नगरपालिका, जैसे Västerås stad',
            'क्षेत्र (region), और स्वास्थ्य के लिए 1177',
            'विश्वविद्यालय',
            'स्टॉकहोम में भारतीय दूतावास।',
          ],
          after: [
            'हम सिर्फ़ उन आधिकारिक पेजों की बातें दिखाते हैं जिन्हें हमने खोलकर पढ़ा है। जिन स्रोतों की हम जाँच नहीं कर सके, वे तब तक नहीं दिखते जब तक कोई उनकी जाँच न कर ले।',
            'सामुदायिक स्रोत, जैसे स्थानीय संगठन और समूह, भी काम के हो सकते हैं। हम उन पर हमेशा लेबल लगाते हैं।',
          ],
        },
        labels: {
          title: '"आधिकारिक" और "समुदाय" लेबल',
          list: [
            'आधिकारिक: किसी सरकारी संस्था, नगरपालिका, क्षेत्र, सरकारी विश्वविद्यालय या दूतावास ने प्रकाशित किया है।',
            'समुदाय: किसी संगठन, समूह या आयोजक ने लिखा है। इसमें काम के अनुभव हो सकते हैं, लेकिन यह आधिकारिक सलाह नहीं है।',
          ],
          after: ['हर जानकारी वाले पेज पर स्रोत का नाम, प्रकाशक, सीधा लिंक और आख़िरी जाँच की तारीख़ दिखती है।'],
        },
        checked: {
          title: '"आख़िरी जाँच" का मतलब',
          body: [
            '"आख़िरी जाँच" वह तारीख़ है जब किसी एडमिन ने आधिकारिक पेज खोलकर देखा कि हमारा सार अब भी उससे मेल खाता है। यह वह तारीख़ नहीं है जब आधिकारिक पेज बदला था।',
            'अगर किसी स्रोत की {days} दिन से ज़्यादा समय से जाँच नहीं हुई है, तो पेज पर "पुरानी हो सकती है" लेबल दिखता है और आपसे कुछ भी करने से पहले आधिकारिक पेज देखने को कहा जाता है। यह समय एडमिन तय करते हैं।',
            'अंग्रेज़ी, स्वीडिश और हिन्दी में हमारे सार हमारी टीम लिखती है। अगर वे आधिकारिक पेज से अलग हों, तो आधिकारिक पेज ही सही है।',
          ],
        },
        eligibility: {
          title: 'हम कभी पात्रता तय नहीं करते',
          body: [
            'नियम आपकी निजी स्थिति पर निर्भर करते हैं, जैसे आपकी नागरिकता, आपकी नौकरी या आपकी पढ़ाई।',
            'हम कभी नहीं कहते कि आप पात्र हैं। हम लिखते हैं "देखें कि यह आप पर लागू होता है या नहीं" और आधिकारिक पेज का लिंक देते हैं।',
          ],
        },
        report: {
          title: 'जानकारी में गलती बताएँ',
          body: ['अगर कुछ गलत या पुराना है, तो जानकारी वाले पेज पर "गलती बताएँ" इस्तेमाल करें। हर रिपोर्ट को एक एडमिन देखता है।'],
        },
      },
    },
    contact: {
      title: 'संपर्क',
      lede: 'इस प्रोटोटाइप की टीम तक कैसे पहुँचें, और तुरंत मदद कहाँ मिलेगी।',
      sections: {
        emergency: {
          title: 'आपातकाल और स्वास्थ्य सलाह',
          body: ['यह वेबसाइट आपातकाल में मदद नहीं कर सकती। अगर किसी की जान ख़तरे में है, तो 112 पर कॉल करें। नर्स से स्वास्थ्य सलाह के लिए 1177 पर कॉल करें।'],
        },
        problem: {
          title: 'किसी पेज पर समस्या बताएँ',
          body: ['किसी भी जानकारी वाले पेज पर "गलती बताएँ" इस्तेमाल करें, या किसी कार्यक्रम, सवाल या पोस्ट पर "शिकायत करें" इस्तेमाल करें। हर रिपोर्ट को एडमिन देखते हैं।'],
        },
        team: {
          title: 'टीम से संपर्क करें',
          body: [
            'यह वेबसाइट Young InnoHack 2026 के लिए एक प्रोटोटाइप है। फ़ीडबैक देने या इसके बारे में पूछने के लिए Young InnoHack कार्यक्रम में टीम से बात करें।',
            'अपना डेटा डाउनलोड करने या हटाने के लिए "खाता" पेज इस्तेमाल करें। अगर वह काम न करे, तो टीम से संपर्क करें।',
          ],
        },
        embassy: {
          title: 'स्टॉकहोम में भारतीय दूतावास',
          body: [
            'यह वेबसाइट दूतावास नहीं चलाता, और यह पासपोर्ट, वीज़ा या OCI कार्ड जैसे कांसुलर सवालों के जवाब नहीं दे सकती।',
            'दूतावास के अपने संपर्क विवरण उसकी आधिकारिक वेबसाइट पर हैं:',
          ],
        },
      },
      embassyLink: 'कांसुलर सवाल, भारतीय दूतावास, स्टॉकहोम (अंग्रेज़ी में)',
    },
    links: {
      contact: '"संपर्क" पेज पर जाएँ',
      account: '"खाता" पेज पर जाएँ',
    },
    notFound: {
      title: 'पेज नहीं मिला',
      lede: 'हमें यह पेज नहीं मिला। पता जाँचें, या इनमें से किसी पेज पर जाएँ।',
    },
  },
})
