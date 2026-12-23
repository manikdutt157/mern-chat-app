import mongoose from "mongoose";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import { getRecieverSocketId, io } from "../socket/socket.js";

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const toMessageResponse = (msg) => {
  const obj = typeof msg.toJSON === "function" ? msg.toJSON() : msg;
  return {
    ...obj,
    fileUrl: obj.fileData || obj.fileType ? `/api/messages/file/${obj._id}` : null,
    fileData: undefined,
  };
};

export const sendMessage = async (req, res) => {
  try {
    const { message } = req.body;
    const { id: recieverId } = req.params;
    const senderId = req.user._id;

    if (!isValidObjectId(recieverId)) {
      return res.status(400).json({ error: "Invalid recipient id" });
    }

    if (String(senderId) === String(recieverId)) {
      return res.status(400).json({ error: "You cannot message yourself" });
    }

    const receiverExists = await User.exists({ _id: recieverId });
    if (!receiverExists) {
      return res.status(404).json({ error: "Recipient not found" });
    }

    const trimmedMessage = typeof message === "string" ? message.trim() : "";
    if (!trimmedMessage && !req.file) {
      return res.status(400).json({ error: "Message text or file is required" });
    }

    if (trimmedMessage.length > 2000) {
      return res.status(400).json({ error: "Message is too long (max 2000 chars)" });
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [senderId, recieverId] },
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [senderId, recieverId],
      });
    }

    const messageData = {
      senderId,
      recieverId,
      message: trimmedMessage,
    };

    if (req.file) {
      messageData.fileData = req.file.buffer;
      messageData.contentType = req.file.mimetype;
      messageData.fileType = req.file.mimetype.startsWith("image/") ? "image" : "document";
      messageData.fileName = req.file.originalname;
    }

    const newMessage = new Message(messageData);
    conversation.messages.push(newMessage._id);

    await Promise.all([conversation.save(), newMessage.save()]);

    const messageForResponse = toMessageResponse(newMessage);

    const recieverSocketId = getRecieverSocketId(recieverId);
    if (recieverSocketId) {
      io.to(recieverSocketId).emit("newMessage", messageForResponse);
    }

    return res.status(201).json(messageForResponse);
  } catch (error) {
    console.error("Error in sendMessage controller:", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const senderId = req.user._id;

    if (!isValidObjectId(userToChatId)) {
      return res.status(400).json({ error: "Invalid user id" });
    }

    const conversation = await Conversation.findOne({
      participants: { $all: [senderId, userToChatId] },
    }).populate("messages");

    if (!conversation) return res.status(200).json([]);

    const messages = conversation.messages
      .filter(Boolean)
      .map((msg) => toMessageResponse(msg));

    return res.status(200).json(messages);
  } catch (error) {
    console.error("Error in getMessages controller:", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

export const getMessageFile = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = String(req.user._id);

    if (!isValidObjectId(messageId)) {
      return res.status(400).json({ error: "Invalid message id" });
    }

    const message = await Message.findById(messageId);
    if (!message || !message.fileData) {
      return res.status(404).json({ error: "File not found" });
    }

    // Only participants in the conversation (sender/receiver) can access the file.
    const isParticipant =
      String(message.senderId) === userId || String(message.recieverId) === userId;
    if (!isParticipant) {
      return res.status(403).json({ error: "Forbidden" });
    }

    res.set("Content-Type", message.contentType || "application/octet-stream");
    res.set("X-Content-Type-Options", "nosniff");

    const safeName = (message.fileName || "file").replace(/[^a-zA-Z0-9._-]/g, "_");
    if (message.fileType === "document") {
      res.set("Content-Disposition", `attachment; filename="${safeName}"`);
    } else {
      res.set("Content-Disposition", `inline; filename="${safeName}"`);
    }

    return res.send(message.fileData);
  } catch (error) {
    console.error("Error in getMessageFile controller:", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

export const deleteMessages = async (req, res) => {
  try {
    const { messageIds } = req.body;
    const userId = req.user._id;

    if (!Array.isArray(messageIds) || messageIds.length === 0) {
      return res.status(400).json({ error: "No messages to delete" });
    }

    const validIds = messageIds.filter((id) => isValidObjectId(id));
    if (validIds.length === 0) {
      return res.status(400).json({ error: "No valid message ids provided" });
    }

    // Only allow deleting messages sent by the current user.
    const messages = await Message.find({
      _id: { $in: validIds },
      senderId: userId,
    }).select("_id");

    if (messages.length === 0) {
      return res.status(404).json({ error: "No messages found" });
    }

    const ids = messages.map((msg) => msg._id);

    const [deleteResult] = await Promise.all([
      Message.deleteMany({ _id: { $in: ids } }),
      Conversation.updateMany({ messages: { $in: ids } }, { $pull: { messages: { $in: ids } } }),
    ]);

    return res.status(200).json({
      message: "Messages deleted successfully",
      deletedCount: deleteResult.deletedCount || 0,
    });
  } catch (error) {
    console.error("Error in deleteMessages controller:", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};
