/* ES5 launcher for a developer-only hosted TV proof of concept. */
(function () {
    'use strict';
    var destination = 'https://zagraj.fun/tv';
    var button = document.getElementById('open');
    var status = document.getElementById('status');
    var started = false;

    function showOffline() {
        status.textContent = 'Brak połączenia. Połącz telewizor z internetem i naciśnij OK.';
        button.textContent = 'Spróbuj ponownie';
        button.focus();
    }

    function launch() {
        if (started) return;
        if (navigator.onLine === false) {
            showOffline();
            return;
        }
        started = true;
        status.textContent = 'Otwieranie zaGRAj…';
        // Fixed HTTPS URL; no input, secrets, iframe, or privileged TV API.
        try {
            window.location.replace(destination);
        } catch (error) {
            started = false;
            status.textContent = 'Nie udało się otworzyć platformy. Naciśnij OK, aby spróbować ponownie.';
            button.focus();
        }
    }

    button.addEventListener('click', launch);
    window.addEventListener('offline', function () {
        if (!started) showOffline();
    });
    window.addEventListener('online', function () {
        if (!started) {
            status.textContent = 'Połączenie dostępne. Naciśnij OK.';
            button.textContent = 'Otwórz zaGRAj';
        }
    });
    button.focus();
    if (navigator.onLine === false) showOffline();
    else window.setTimeout(launch, 450);
}());
