import axios from "axios";
import FormData from "form-data";
import userModel from "../models/userModel.js";

export const generateImage = async (req, res) => {
  try {
    const { prompt } = req.body;
    const { userId } = req.user; // ✅ from middleware

    if (!userId || !prompt) {
      return res.json({ success: false, message: "Missing Details" });
    }

    const user = await userModel.findById(userId);
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    if (user.creditBalance <= 0) {
      return res.json({
        success: false,
        message: "No Credit Balance",
        creditBalance: user.creditBalance,
      });
    }

    // ClipDrop API call
    const formData = new FormData();
formData.append("prompt", prompt);

const { data } = await axios.post(
  "https://clipdrop-api.co/text-to-image/v1",
  formData,
  {
    headers: {
      ...formData.getHeaders(), // ✅ required
      "x-api-key": process.env.CLIPDROP_API,
    },
    responseType: "arraybuffer",
  }
);

const base64Image = Buffer.from(data, "binary").toString("base64");
const resultImage = `data:image/png;base64,${base64Image}`;

    // Deduct 1 credit
    user.creditBalance -= 1;
    await user.save();

    res.json({
      success: true,
      message: "Image Generated",
      creditBalance: user.creditBalance,
      resultImage,
    });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};
