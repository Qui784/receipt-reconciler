import {
    LayoutDashboard,
    FileUp,
    ReceiptText,
    ArrowLeftRight,
    Layers,
} from "lucide-react";

import type { Screen } from "../types";
import "./Sidebar.css";

type SidebarProps = {
    currentScreen: Screen;
    onNavigate: (screen: Screen) => void;
};

const navigationItems = [
    {
        id: "dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
    },
    {
        id: "import",
        label: "Import Statement",
        icon: FileUp,
    },
    {
        id: "receipts",
        label: "Add Receipt",
        icon: ReceiptText,
    },
    {
        id: "reconciliation",
        label: "Reconciliation",
        icon: ArrowLeftRight,
    },
] as const;

// render the sidebar
export default function Sidebar({
    currentScreen,
    onNavigate,
}: SidebarProps) {
    return(
        <aside className="sidebar">
            <div className="sidebar-brand">
                <Layers size={30} />

                <span>Receipt Reconciler</span>
            </div>

            <nav
                className="sidebar-nav"
                aria-label="Main navigation"
            >
                {navigationItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentScreen === item.id;

                    return (
                        <button
                            key={item.id}
                            type="button"
                            className={`sidebar-link ${
                                isActive ? "active" : ""
                            }`}
                            onClick={() => onNavigate(item.id)}
                            aria-current={isActive ? "page" : undefined}
                        >
                            <Icon size={20} />

                            <span>{item.label}</span>
                        </button>
                    );
                })}
            </nav>
        </aside>
    );
}