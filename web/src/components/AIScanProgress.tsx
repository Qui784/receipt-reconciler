import { useEffect, useState } from "react";

export default function AIScanProgress() {
    const [elapsedSeconds, setElapsedSeconds] = useState(0);

    useEffect(() => {
        const startTime = Date.now();

        const timer = window.setInterval(() => {
            const seconds = Math.floor(
                (Date.now() - startTime) / 1000
            );

            setElapsedSeconds(seconds);
        }, 1000);

        return () => {
            window.clearInterval(timer);
        };
    }, []);

    return (
        <section>
            <p role="status">
                Analyzing your receipt with AI...
            </p>

            <progress aria-label="AI receipt extraction" />

            <p>Elapsed time: {elapsedSeconds}s</p>

            <p>
                This may take up to two minutes.
            </p>
        </section>
    );
}