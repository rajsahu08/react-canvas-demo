import React, { useEffect, useRef } from "react";
import { Canvas, FabricImage, IText } from "fabric";

function App() {
  const canvasRef = useRef(null);
  const fabricCanvas = useRef(null);
  const fileInputRef = useRef(null);
  const containerRef = useRef(null);
  const [canvasDimensions, setCanvasDimensions] = React.useState({
    width: 800,
    height: 600,
  });

  const resizeCanvas = () => {
    if (!containerRef.current || !fabricCanvas.current) return;

    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    
    // Mobile-optimized calculations
    const isMobile = windowWidth < 640;
    const headerHeight = isMobile ? 50 : 60;
    const buttonsHeight = isMobile ? 110 : 80;
    const containerPadding = windowWidth >= 1024 ? 48 : windowWidth >= 640 ? 40 : 24;
    const canvasPadding = windowWidth >= 1024 ? 32 : windowWidth >= 640 ? 28 : 16;
    
    // Calculate available space for canvas
    const availableWidth = windowWidth - (containerPadding * 2) - (canvasPadding * 2);
    const availableHeight = windowHeight - headerHeight - buttonsHeight - (containerPadding * 2) - (canvasPadding * 2);

    // Start with maximum possible size - increased width
    let width = Math.min(availableWidth * 0.95, 1300);
    let height = (width * 3) / 4;

    // If height exceeds available space, scale down based on height
    if (height > availableHeight) {
      height = availableHeight;
      width = (height * 4) / 3;
    }

    // Ensure canvas fits within available width
    if (width > availableWidth) {
      width = availableWidth;
      height = (width * 3) / 4;
    }

    // Set minimum sizes
    width = Math.max(width, 280);
    height = Math.max(height, 210);

    setCanvasDimensions({ width, height });
    fabricCanvas.current.setDimensions({ width, height });
    fabricCanvas.current.requestRenderAll();
  };

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    const canvas = new Canvas(canvasEl, {
      backgroundColor: "#ffffff",
      width: canvasDimensions.width,
      height: canvasDimensions.height,
      preserveObjectStacking: true,
    });

    fabricCanvas.current = canvas;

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

    canvas.on("object:scaling", (e) => {
      const obj = e.target;
      if (!obj) return;
      const w = obj.getScaledWidth();
      const h = obj.getScaledHeight();
      if (obj.left + w > canvas.width)
        obj.scaleX = (canvas.width - obj.left) / obj.width;
      if (obj.top + h > canvas.height)
        obj.scaleY = (canvas.height - obj.top) / obj.height;
      if (obj.left < 0) {
        obj.scaleX = Math.max(
          (obj.scaleX * obj.width + obj.left) / obj.width,
          0.1
        );
        obj.left = 0;
      }
      if (obj.top < 0) {
        obj.scaleY = Math.max(
          (obj.scaleY * obj.height + obj.top) / obj.height,
          0.1
        );
        obj.top = 0;
      }
      obj.scaleX = Math.max(obj.scaleX, 0.1);
      obj.scaleY = Math.max(obj.scaleY, 0.1);
    });

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      canvas.dispose();
    };
  }, []);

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
        crossOrigin: "anonymous",
      });
      const max = Math.min(canvasDimensions.width, canvasDimensions.height) * 0.5;
      const scale = Math.min(max / imgInstance.width, max / imgInstance.height, 1);
      
      imgInstance.set({
        left: 50,
        top: 50,
        scaleX: scale,
        scaleY: scale,
        selectable: true,
        hasControls: true,
        cornerStyle: "circle",
        cornerColor: "rgba(0,229,255,0.8)",
        borderColor: "rgba(0,229,255,0.8)",
      });
      fabricCanvas.current.add(imgInstance);
      fabricCanvas.current.requestRenderAll();
    } catch (error) {
      console.error("Image load failed:", error);
    }
  };

  const addText = () => {
    if (!fabricCanvas.current) return;
    const txt = new IText("Edit me", {
      left: 100,
      top: 100,
      fontSize: 32,
      fill: "#1f2937",
      fontFamily: "Arial, sans-serif",
      selectable: true,
      hasControls: true,
      cornerStyle: "circle",
      cornerColor: "rgba(0,229,255,0.8)",
      borderColor: "rgba(0,229,255,0.8)",
    });
    fabricCanvas.current.add(txt);
    fabricCanvas.current.setActiveObject(txt);
    txt.enterEditing();
    fabricCanvas.current.requestRenderAll();
  };

  const download = () => {
    if (!fabricCanvas.current) return;
    const url = fabricCanvas.current.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "canvas-design.png";
    a.click();
  };

  const clearAll = () => {
    if (!fabricCanvas.current || !window.confirm("Clear all objects?")) return;
    fabricCanvas.current.clear();
    fabricCanvas.current.backgroundColor = "#ffffff";
    fabricCanvas.current.requestRenderAll();
  };

  return (
    <div className="h-screen w-full bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center overflow-hidden">
      <div className="w-full h-full flex flex-col items-center max-w-[1600px] px-3 sm:px-5 lg:px-6 py-2 sm:py-3">
        {/* Header */}
        <div className="text-center mb-2 sm:mb-3 flex-shrink-0">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-cyan-400 bg-clip-text text-transparent tracking-tight">
            Canvas Editor
          </h1>
        </div>

        {/* Main Container */}
        <div
          ref={containerRef}
          className="flex-1 flex flex-col bg-gradient-to-br from-slate-900/50 to-slate-800/50 backdrop-blur-xl rounded-xl sm:rounded-2xl shadow-[0_0_60px_rgba(0,229,255,0.15)] border border-cyan-500/20 p-3 sm:p-5 lg:p-6 min-h-0 w-full"
        >
          {/* Control Panel */}
          <div className="flex-shrink-0 mb-3 sm:mb-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 max-w-4xl mx-auto">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="bg-gradient-to-br from-cyan-500/10 to-blue-600/10 hover:from-cyan-500/20 hover:to-blue-600/20 border border-cyan-500/30 hover:border-cyan-400/60 text-cyan-400 font-medium py-2.5 sm:py-3 lg:py-3.5 px-3 sm:px-4 lg:px-5 rounded-lg sm:rounded-xl transition-all duration-300 shadow-[0_0_15px_rgba(0,229,255,0.1)] hover:shadow-[0_0_25px_rgba(0,229,255,0.3)] active:scale-95 backdrop-blur-sm text-xs sm:text-sm"
              >
                <span className="flex items-center justify-center gap-1.5 sm:gap-2">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="hidden sm:inline">Upload</span>
                </span>
              </button>

              <button
                onClick={addText}
                className="bg-gradient-to-br from-cyan-500/10 to-blue-600/10 hover:from-cyan-500/20 hover:to-blue-600/20 border border-cyan-500/30 hover:border-cyan-400/60 text-cyan-400 font-medium py-2.5 sm:py-3 lg:py-3.5 px-3 sm:px-4 lg:px-5 rounded-lg sm:rounded-xl transition-all duration-300 shadow-[0_0_15px_rgba(0,229,255,0.1)] hover:shadow-[0_0_25px_rgba(0,229,255,0.3)] active:scale-95 backdrop-blur-sm text-xs sm:text-sm"
              >
                <span className="flex items-center justify-center gap-1.5 sm:gap-2">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path className="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span className="hidden sm:inline">Text</span>
                </span>
              </button>

              <button
                onClick={download}
                className="bg-gradient-to-br from-cyan-500/10 to-blue-600/10 hover:from-cyan-500/20 hover:to-blue-600/20 border border-cyan-500/30 hover:border-cyan-400/60 text-cyan-400 font-medium py-2.5 sm:py-3 lg:py-3.5 px-3 sm:px-4 lg:px-5 rounded-lg sm:rounded-xl transition-all duration-300 shadow-[0_0_15px_rgba(0,229,255,0.1)] hover:shadow-[0_0_25px_rgba(0,229,255,0.3)] active:scale-95 backdrop-blur-sm text-xs sm:text-sm"
              >
                <span className="flex items-center justify-center gap-1.5 sm:gap-2">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span className="hidden sm:inline">Save</span>
                </span>
              </button>

              <button
                onClick={clearAll}
                className="bg-gradient-to-br from-red-500/10 to-rose-600/10 hover:from-red-500/20 hover:to-rose-600/20 border border-red-500/30 hover:border-red-400/60 text-red-400 font-medium py-2.5 sm:py-3 lg:py-3.5 px-3 sm:px-4 lg:px-5 rounded-lg sm:rounded-xl transition-all duration-300 shadow-[0_0_15px_rgba(239,68,68,0.1)] hover:shadow-[0_0_25px_rgba(239,68,68,0.3)] active:scale-95 backdrop-blur-sm text-xs sm:text-sm"
              >
                <span className="flex items-center justify-center gap-1.5 sm:gap-2">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  <span className="hidden sm:inline">Clear</span>
                </span>
              </button>
            </div>
          </div>

          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleImageUpload}
            className="hidden"
          />

          {/* Canvas Wrapper - Perfectly Centered */}
          <div className="flex-1 flex justify-center items-center bg-slate-950/30 rounded-lg sm:rounded-xl p-2 sm:p-4 lg:p-5 min-h-0 overflow-hidden">
            <canvas
              ref={canvasRef}
              className="border-2 border-cyan-500/50 rounded-md shadow-[0_0_30px_rgba(0,229,255,0.25)]"
              style={{ display: 'block', maxWidth: '100%', maxHeight: '100%' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;