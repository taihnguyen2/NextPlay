import { FaPlaystation, FaXbox, FaWindows, FaApple, FaLinux, FaAndroid, FaGamepad } from 'react-icons/fa';
import { BsNintendoSwitch } from 'react-icons/bs';

function platformIcon(name) {
    if (name.startsWith("PlayStation")) return <FaPlaystation />;
    if (name.startsWith("Xbox")) return <FaXbox />;
    if (name.startsWith("Nintendo Switch")) return <BsNintendoSwitch />;
    if (name.startsWith("PC") || name === "DOS") return <FaWindows />;
    if (name === "Mac" || name === "iOS") return <FaApple />;
    if (name === "Linux") return <FaLinux />;
    if (name === "Android") return <FaAndroid />;
    return <FaGamepad />;
}

export default function PlatformList({ platforms }) {
    return (
        <ul className="platform-list">
            {(platforms ?? []).map((name) => (
                <li key={name}>
                    {platformIcon(name)}
                    <span>{name === "PC (Microsoft Windows)" ? "PC" : name}</span>
                </li>
            ))}
        </ul>
    );
}