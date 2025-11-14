import React, { useEffect, useRef } from "react";
import { Canvas, FabricImage, IText } from "fabric";
import "./App.css";

function App() {
  const canvasRef = useRef(null);
  const fabricCanvas = useRef(null);
  const fileInputRef = useRef(null);
  const wrapperRef = useRef(null);
  const [canvasDimensions, setCanvasDimensions] = React.useState({ width: 800, height: 600 });

  // Handle responsive canvas sizing
  const resizeCanvas = () => {
    if (!wrapperRef.current || !fabricCanvas.current) return;

    const wrapper = wrapperRef.current;
    const availableWidth = wrapper.offsetWidth - 70; // Account for padding
    const maxHeight = window.innerHeight * 0.7;

    // Maintain 4:3 aspect ratio
    let width = Math.min(availableWidth, 800);
    let height = (width * 3) / 4;

    if (height > maxHeight) {
      height = maxHeight;
      width = (height * 4) / 3;
    }

    setCanvasDimensions({ width, height });
    fabricCanvas.current.setDimensions({ width, height });
    fabricCanvas.current.requestRenderAll();
  };

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    const canvas = new Canvas(canvasEl, {
      backgroundColor: "#f5f5f5",
      width: canvasDimensions.width,
      height: canvasDimensions.height,
      preserveObjectStacking: true,
    });

    fabricCanvas.current = canvas;

    // CLAMP MOVING
    canvas.on("object:moving", (e) => {
      const obj = e.target;
      if (!obj) return;
      const w = obj.getScaledWidth();
      const h = obj.getScaledHeight();

      obj.set({
        left: Math.max(obj.left, 0),
        top: Math.max(obj.top, 0),
      });
      obj.set({
        left: Math.min(obj.left, canvas.width - w),
        top: Math.min(obj.top, canvas.height - h),
      });
    });

    // CLAMP SCALING
    canvas.on("object:scaling", (e) => {
      const obj = e.target;
      if (!obj) return;
      const w = obj.getScaledWidth();
      const h = obj.getScaledHeight();

      if (obj.left + w > canvas.width) obj.scaleX = (canvas.width - obj.left) / obj.width;
      if (obj.top + h > canvas.height) obj.scaleY = (canvas.height - obj.top) / obj.height;
      if (obj.left < 0) {
        obj.scaleX = Math.max((obj.scaleX * obj.width + obj.left) / obj.width, 0.1);
        obj.left = 0;
      }
      if (obj.top < 0) {
        obj.scaleY = Math.max((obj.scaleY * obj.height + obj.top) / obj.height, 0.1);
        obj.top = 0;
      }
      obj.scaleX = Math.max(obj.scaleX, 0.1);
      obj.scaleY = Math.max(obj.scaleY, 0.1);
    });

    // Initial canvas size and listen for resize
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      canvas.dispose();
    };
  }, []);

  // UPLOAD IMAGE
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !fabricCanvas.current) return;

    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    try {
      const imgInstance = await FabricImage.fromURL(dataUrl, {
        crossOrigin: 'anonymous'
      });

      const max = Math.min(canvasRef.current.width, canvasRef.current.height) * 0.4;
      const scale = Math.min(max / imgInstance.width, max / imgInstance.height, 1);

      imgInstance.set({
        left: 50 + Math.random() * 200,
        top: 50 + Math.random() * 200,
        scaleX: scale,
        scaleY: scale,
        selectable: true,
        hasControls: true,
        cornerStyle: "circle",
        cornerColor: "rgba(100,100,255,0.7)",
      });

      fabricCanvas.current.add(imgInstance);
      fabricCanvas.current.requestRenderAll();
    } catch (error) {
      console.error("Image load failed:", error);
    }
  };

  // ADD TEXT
  const addText = () => {
    if (!fabricCanvas.current) return;
    const txt = new IText("Edit me", {
      left: 100,
      top: 100,
      fontSize: 32,
      fill: "#000",
      selectable: true,
      hasControls: true,
    });
    fabricCanvas.current.add(txt);
    fabricCanvas.current.setActiveObject(txt);
    txt.enterEditing();
    fabricCanvas.current.requestRenderAll();
  };

  // DOWNLOAD
  const download = () => {
    if (!fabricCanvas.current) return;
    const url = fabricCanvas.current.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "canvas.png";
    a.click();
  };

  // CLEAR
  const clearAll = () => {
    if (!fabricCanvas.current || !window.confirm("Clear all?")) return;
    fabricCanvas.current.clear();
    fabricCanvas.current.backgroundColor = "#ffffff";
    fabricCanvas.current.requestRenderAll();
  };

  return (
    <div className="App">
      <h1>Fabric.js v6 Editor</h1>

      <div className="toolbar">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          style={{ display: "none" }}
        />
        <button onClick={() => fileInputRef.current?.click()}>Upload Image</button>
        <button onClick={addText}>Add Text</button>
        <button onClick={download}>Download</button>
        <button onClick={clearAll}>Clear</button>
      </div>

      <div className="canvas-wrapper" ref={wrapperRef}>
        <canvas ref={canvasRef} width={canvasDimensions.width} height={canvasDimensions.height} />
      </div>
    </div>
  );
}

export default App;