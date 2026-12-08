// What a browser sees at an address the console doesn't serve. All in one piece, with its own
// styles and no pictures, fonts or links to other sites: the room's Wi-Fi may have no internet.

export const NOT_FOUND_PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Page not found · Lo! Quiz</title>
<style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 1.5rem;
        background: #FBF6EA; color: #1B1446;
        font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; text-align: center; }
    main { max-width: 26rem; }
    .code { margin: 0; font-size: 5.5rem; font-weight: 800; line-height: 1; color: #4B36D6; }
    h1 { margin: 0.75rem 0 0.25rem; font-size: 1.6rem; }
    p { margin: 0 0 1.5rem; color: #5D5784; }
    nav { display: grid; gap: 0.6rem; }
    a { display: block; padding: 0.85rem 1rem; border-radius: 0.75rem; font-weight: 600;
        text-decoration: none; border: 1px solid rgba(27, 20, 70, 0.15); background: #fff; color: #1B1446; }
    a.main { background: #2F1FA0; border-color: #2F1FA0; color: #fff; }
    a:focus-visible { outline: 3px solid #4B36D6; outline-offset: 2px; }
</style>
</head>
<body>
<main>
    <p class="code" aria-hidden="true">404</p>
    <h1>We can't find that page</h1>
    <p>The address may have a typo. These are the screens this laptop serves.</p>
    <nav aria-label="Screens">
        <a class="main" href="/">Join the quiz</a>
        <a href="/host">Host dashboard</a>
        <a href="/tv">TV screen</a>
    </nav>
</main>
</body>
</html>
`;
