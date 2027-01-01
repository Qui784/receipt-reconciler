/* Reusable summary card */

type StatCardProps = {
    title: string;
    value: string | number;
    description?: string;
};

export default function StatCard ({
    title,
    value,
    description
}: StatCardProps) {
    return (
        <article className="stat-card">
            <h3>{title}</h3>

            <p className="stat-value">{value}</p>

            {description && (
                <p className="stat-description">{description}</p>
            )}
        </article>
    );
}