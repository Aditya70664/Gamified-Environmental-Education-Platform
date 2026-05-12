import React, { useState } from "react";

export default function MiniGames({ activeTab }) {
  // ✅ Eco Quiz state
  const [quizQuestion] = useState({
    q: "Which of these is recyclable?",
    options: ["Plastic Bottle", "Food Waste", "Battery"]
  });

  // ✅ Spin the Wheel state
  const [spinResult, setSpinResult] = useState(null);

  // ✅ Trash Sorter state
  const [currentTrashItem, setCurrentTrashItem] = useState("Banana Peel");
  const [trashFeedback, setTrashFeedback] = useState("");

  // ✅ Eco Memory Match state
  const initialCards = [
    { icon: "🌳", flipped: false, matched: false },
    { icon: "🌳", flipped: false, matched: false },
    { icon: "♻", flipped: false, matched: false },
    { icon: "♻", flipped: false, matched: false },
    { icon: "💡", flipped: false, matched: false },
    { icon: "💡", flipped: false, matched: false },
    { icon: "🚰", flipped: false, matched: false },
    { icon: "🚰", flipped: false, matched: false }
  ];
  const [memoryCards, setMemoryCards] = useState(initialCards);
  const [flippedIndexes, setFlippedIndexes] = useState([]);
  const allMatched = memoryCards.every(card => card.matched);

  // ✅ Handlers
  const handleQuiz = (opt) => {
    if (opt === "Plastic Bottle") {
      alert("✅ Correct! Plastic bottles can be recycled.");
    } else {
      alert("❌ Try again! That’s not recyclable.");
    }
  };

  const handleSpin = () => {
    const points = Math.floor(Math.random() * 100) + 1; // 1–100
    setSpinResult(points);
  };

  const handleTrashSort = (bin) => {
    if (currentTrashItem === "Banana Peel" && bin === "Organic") {
      setTrashFeedback("✅ Correct! Banana Peel is Organic waste.");
    } else {
      setTrashFeedback("❌ Incorrect, try again!");
    }
  };

  const handleCardFlip = (index) => {
    if (memoryCards[index].flipped || memoryCards[index].matched) return;

    const newCards = [...memoryCards];
    newCards[index].flipped = true;
    setMemoryCards(newCards);
    const newFlipped = [...flippedIndexes, index];

    if (newFlipped.length === 2) {
      const [i1, i2] = newFlipped;
      if (memoryCards[i1].icon === memoryCards[i2].icon) {
        setTimeout(() => {
          const updated = [...memoryCards];
          updated[i1].matched = true;
          updated[i2].matched = true;
          setMemoryCards(updated);
          setFlippedIndexes([]);
        }, 500);
      } else {
        setTimeout(() => {
          const updated = [...memoryCards];
          updated[i1].flipped = false;
          updated[i2].flipped = false;
          setMemoryCards(updated);
          setFlippedIndexes([]);
        }, 800);
      }
    } else {
      setFlippedIndexes(newFlipped);
    }
  };

  return (
    <>
      {/* 🎮 Mini-Games Tab */}
      {activeTab === "miniGames" && (
        <div className="space-y-6">
          {/* Eco Quiz */}
          <div className="bg-white shadow-lg rounded-2xl p-4">
            <h3 className="text-lg font-semibold mb-2">🌿 Eco Quiz</h3>
            <p>{quizQuestion.q}</p>
            <div className="mt-2 space-y-2">
              {quizQuestion.options.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => handleQuiz(opt)}
                  className="w-full bg-green-100 hover:bg-green-200 px-3 py-2 rounded-lg"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Spin the Wheel */}
          <div className="bg-white shadow-lg rounded-2xl p-4">
            <h3 className="text-lg font-semibold mb-2">🎡 Spin the Wheel</h3>
            <button
              onClick={handleSpin}
              className="bg-yellow-400 hover:bg-yellow-500 px-4 py-2 rounded-lg"
            >
              Spin Now!
            </button>
            {spinResult !== null && (
              <p className="mt-2 font-medium">You won {spinResult} points!</p>
            )}
          </div>

          {/* Trash Sorter */}
          <div className="bg-white shadow-lg rounded-2xl p-4">
            <h3 className="text-lg font-semibold mb-2">♻ Trash Sorter</h3>
            <p>
              Sort the item: <span className="font-bold">{currentTrashItem}</span>
            </p>
            <div className="flex gap-3 mt-2">
              {["Recyclable", "Organic", "E-Waste"].map((bin, i) => (
                <button
                  key={i}
                  onClick={() => handleTrashSort(bin)}
                  className="bg-blue-100 hover:bg-blue-200 px-3 py-2 rounded-lg"
                >
                  {bin}
                </button>
              ))}
            </div>
            {trashFeedback && <p className="mt-2">{trashFeedback}</p>}
          </div>

          {/* Eco Memory Match */}
          <div className="bg-white shadow-lg rounded-2xl p-4">
            <h3 className="text-lg font-semibold mb-2">🧠 Eco Memory Match</h3>
            <div className="grid grid-cols-4 gap-2">
              {memoryCards.map((card, index) => (
                <button
                  key={index}
                  onClick={() => handleCardFlip(index)}
                  className={`h-16 flex items-center justify-center rounded-lg 
                    ${card.flipped || card.matched ? "bg-green-300" : "bg-gray-200"}`}
                >
                  {card.flipped || card.matched ? card.icon : "❓"}
                </button>
              ))}
            </div>
            {allMatched && (
              <p className="mt-3 font-medium text-green-600">
                🎉 You matched all cards!
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
