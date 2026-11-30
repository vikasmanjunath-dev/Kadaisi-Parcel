// Foreground instance masks from macOS Vision, one 8-bit image per frame (0 = background, n = instance n).
import Foundation
import Vision
import CoreImage
import AppKit

let args = CommandLine.arguments   // frames as raw RGBA on stdin: width height
let width = Int(args[1])!, height = Int(args[2])!
let stride = width * 4
let space = CGColorSpaceCreateDeviceRGB()
let input = FileHandle.standardInput, output = FileHandle.standardOutput
var index = 0

func readFrame() -> Data? {
  var data = Data(capacity: stride * height)
  while data.count < stride * height {
    let chunk = input.readData(ofLength: stride * height - data.count)
    if chunk.isEmpty { return nil }
    data.append(chunk)
  }
  return data
}

while let frame = readFrame() {
  autoreleasepool {
    let provider = CGDataProvider(data: frame as CFData)!
    let image = CGImage(width: width, height: height, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: stride, space: space,
      bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue), provider: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent)!
    var out = Data(count: width * height)
    let request = VNGenerateForegroundInstanceMaskRequest()
    let handler = VNImageRequestHandler(cgImage: image, options: [:])
    do {
      try handler.perform([request])
      if let result = request.results?.first {
        // soft matte per instance at full resolution; keep the strongest instance per pixel
        var best = [Float](repeating: 0.5, count: width * height)
        for instance in result.allInstances {
          let mask = try result.generateScaledMaskForImage(forInstances: IndexSet(integer: instance), from: handler)
          CVPixelBufferLockBaseAddress(mask, .readOnly)
          let rowBytes = CVPixelBufferGetBytesPerRow(mask)
          let base = CVPixelBufferGetBaseAddress(mask)!
          out.withUnsafeMutableBytes { (o: UnsafeMutableRawBufferPointer) in
            for y in 0..<height {
              let row = base.advanced(by: y * rowBytes).assumingMemoryBound(to: Float32.self)
              for x in 0..<width where row[x] > best[y * width + x] {
                best[y * width + x] = row[x]
                o[y * width + x] = UInt8(min(instance, 255))
              }
            }
          }
          CVPixelBufferUnlockBaseAddress(mask, .readOnly)
        }
      }
    } catch { FileHandle.standardError.write("frame \(index): \(error)\n".data(using: .utf8)!) }
    output.write(out)
    index += 1
  }
}
