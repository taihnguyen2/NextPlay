import { useState } from 'react';

export default function Gallery({ images, title }) {
    const [selected, setSelected] = useState(0)

    if (!images || images.length === 0) return null

    return (
        <div className="gallery">
            <img
                className="gallery-main"
                src={images[selected].replace("t_screenshot_big", "t_720p")}
                alt={`${title} screenshot ${selected + 1}`}
            />
            <div className="gallery-thumbs">
                {images.map((url, index) => (
                    <button
                        key={url}
                        type="button"
                        className={index === selected ? "active" : ""}
                        aria-label={`Show screenshot ${index + 1}`}
                        onClick={() => setSelected(index)}
                    >
                        <img src={url} alt="" />
                    </button>
                ))}
            </div>
        </div>
    );
}