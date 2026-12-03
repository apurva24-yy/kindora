
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
require("dotenv").config();

const connectDB = require("./config/db");
const Item = require("./models/Item");
const User = require("./models/User");
const authRoutes = require("./routes/authRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// =====================================
// MIDDLEWARE
// =====================================

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
  origin: allowedOrigins
}));
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

// =====================================
// VERIFY LOGGED-IN USER
// =====================================

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Please log in to continue.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const user = await User.findById(decoded.userId)
      .select("-password");

    if (!user) {
      return res.status(401).json({
        message: "User not found.",
      });
    }

    req.user = user;
    next();

  } catch (error) {
    res.status(401).json({
      message: "Invalid or expired session. Please log in again.",
    });
  }
};

// =====================================
// VALIDATE ITEM ID
// =====================================

const validateId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      message: "Invalid item ID.",
    });
  }

  next();
};

// =====================================
// WELCOME ROUTE
// =====================================

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to Kindora API ðŸ’—",
    status: "Running",
  });
});

// =====================================
// GET ALL COMMUNITY ITEMS
// =====================================

app.get("/api/items", async (req, res) => {
  try {
    const items = await Item.find()
      .select("-requestMessage -requestedBy -requestedAt")
      .populate("owner", "name")
      .sort({ createdAt: -1 });

    res.status(200).json(items);

  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve items.",
    });
  }
});

// =====================================
// GET MY LISTINGS
// =====================================

app.get(
  "/api/items/my-listings",
  protect,
  async (req, res) => {
    try {
      const items = await Item.find({
        owner: req.user._id,
      })
        .populate("requestedBy", "name")
        .sort({ createdAt: -1 });

      res.status(200).json(items);

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve your listings.",
      });
    }
  }
);

// =====================================
// GET MY REQUESTS
// =====================================

app.get(
  "/api/items/my-requests",
  protect,
  async (req, res) => {
    try {
      const items = await Item.find({
        requestedBy: req.user._id,
        status: {
          $in: ["Requested", "Claimed"],
        },
      })
        .populate("owner", "name")
        .sort({ requestedAt: -1 });

      res.status(200).json(items);

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve your requests.",
      });
    }
  }
);

// =====================================
// GET INCOMING REQUESTS
// =====================================

app.get(
  "/api/items/incoming-requests",
  protect,
  async (req, res) => {
    try {
      const items = await Item.find({
        owner: req.user._id,
        status: "Requested",
        requestedBy: { $ne: null },
      })
        .populate("requestedBy", "name")
        .sort({ requestedAt: -1 });

      res.status(200).json(items);

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve incoming requests.",
      });
    }
  }
);

// =====================================
// CREATE A LISTING
// =====================================

app.post("/api/items", protect, async (req, res) => {
  try {
    const {
      title,
      category,
      condition,
      location,
      description,
      type,
    } = req.body || {};

    if (
      typeof title !== "string" ||
      !title.trim() ||
      !category ||
      typeof location !== "string" ||
      !location.trim() ||
      typeof description !== "string" ||
      !description.trim()
    ) {
      return res.status(400).json({
        message: "Please provide all required item details.",
      });
    }

    const newItem = new Item({
      title: title.trim(),
      category,
      condition: condition || "Good",
      location: location.trim(),
      description: description.trim(),
      type: type || "Donate",
      owner: req.user._id,
      status: "Available",
      requestedBy: null,
      requestMessage: "",
      requestedAt: null,
      claimedAt: null,
    });

    const savedItem = await newItem.save();

    res.status(201).json({
      message: "Item shared successfully! ðŸ’—",
      item: savedItem,
    });

  } catch (error) {
    res.status(
      error.name === "ValidationError" ? 400 : 500
    ).json({
      message: "Failed to save item.",
    });
  }
});

// =====================================
// REQUEST AN ITEM
// =====================================

app.post(
  "/api/items/:id/request",
  protect,
  validateId,
  async (req, res) => {
    try {
      const message = req.body?.message ?? "";

      if (
        typeof message !== "string" ||
        message.trim().length > 500
      ) {
        return res.status(400).json({
          message: "Request message must be at most 500 characters.",
        });
      }

      const item = await Item.findById(req.params.id);

      if (!item) {
        return res.status(404).json({
          message: "Item not found.",
        });
      }

      if (!item.owner) {
        return res.status(400).json({
          message: "This listing does not have a valid owner.",
        });
      }

      if (
        item.owner.toString() ===
        req.user._id.toString()
      ) {
        return res.status(403).json({
          message: "You cannot request your own item.",
        });
      }

      // Atomic update prevents simultaneous requests

      const updatedItem = await Item.findOneAndUpdate(
        {
          _id: req.params.id,
          owner: item.owner,
          status: "Available",
          requestedBy: null,
        },
        {
          $set: {
            status: "Requested",
            requestedBy: req.user._id,
            requestMessage: message.trim(),
            requestedAt: new Date(),
            claimedAt: null,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      ).populate("owner", "name");

      if (!updatedItem) {
        return res.status(409).json({
          message: "This item is no longer available.",
        });
      }

      res.status(200).json({
        message: "Request sent successfully! ðŸ’Œ",
        item: updatedItem,
      });

    } catch (error) {
      res.status(500).json({
        message: "Failed to request this item.",
      });
    }
  }
);

// =====================================
// APPROVE A REQUEST
// =====================================

app.put(
  "/api/items/:id/approve",
  protect,
  validateId,
  async (req, res) => {
    try {
      const updatedItem = await Item.findOneAndUpdate(
        {
          _id: req.params.id,
          owner: req.user._id,
          status: "Requested",
          requestedBy: { $ne: null },
        },
        {
          $set: {
            status: "Claimed",
            claimedAt: new Date(),
          },
        },
        {
          new: true,
          runValidators: true,
        }
      ).populate("requestedBy", "name");

      if (!updatedItem) {
        return res.status(409).json({
          message: "No pending request that you can approve.",
        });
      }

      res.status(200).json({
        message: "Request approved successfully! ðŸ’—",
        item: updatedItem,
      });

    } catch (error) {
      res.status(500).json({
        message: "Failed to approve request.",
      });
    }
  }
);

// =====================================
// REJECT A REQUEST
// =====================================

app.put(
  "/api/items/:id/reject",
  protect,
  validateId,
  async (req, res) => {
    try {
      const updatedItem = await Item.findOneAndUpdate(
        {
          _id: req.params.id,
          owner: req.user._id,
          status: "Requested",
          requestedBy: { $ne: null },
        },
        {
          $set: {
            status: "Available",
            requestedBy: null,
            requestMessage: "",
            requestedAt: null,
            claimedAt: null,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!updatedItem) {
        return res.status(409).json({
          message: "No pending request that you can reject.",
        });
      }

      res.status(200).json({
        message: "Request rejected. Item is available again.",
        item: updatedItem,
      });

    } catch (error) {
      res.status(500).json({
        message: "Failed to reject request.",
      });
    }
  }
);

// =====================================
// CANCEL A REQUEST
// =====================================

app.put(
  "/api/items/:id/cancel-request",
  protect,
  validateId,
  async (req, res) => {
    try {
      const updatedItem = await Item.findOneAndUpdate(
        {
          _id: req.params.id,
          requestedBy: req.user._id,
          status: "Requested",
        },
        {
          $set: {
            status: "Available",
            requestedBy: null,
            requestMessage: "",
            requestedAt: null,
            claimedAt: null,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!updatedItem) {
        return res.status(409).json({
          message: "No pending request that you can cancel.",
        });
      }

      res.status(200).json({
        message: "Your request has been cancelled.",
        item: updatedItem,
      });

    } catch (error) {
      res.status(500).json({
        message: "Failed to cancel request.",
      });
    }
  }
);

// =====================================
// EDIT A LISTING
// =====================================

app.put(
  "/api/items/:id",
  protect,
  validateId,
  async (req, res) => {
    try {
      const item = await Item.findById(req.params.id);

      if (!item) {
        return res.status(404).json({
          message: "Item not found.",
        });
      }

      if (
        !item.owner ||
        item.owner.toString() !== req.user._id.toString()
      ) {
        return res.status(403).json({
          message: "You can only edit your own listings.",
        });
      }

      const allowedFields = [
        "title",
        "category",
        "condition",
        "location",
        "description",
        "type",
      ];

      const updates = {};

      allowedFields.forEach((field) => {
        if (req.body?.[field] !== undefined) {
          updates[field] = req.body[field];
        }
      });

      const updatedItem = await Item.findOneAndUpdate(
        {
          _id: req.params.id,
          owner: req.user._id,
          status: "Available",
        },
        {
          $set: updates,
        },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!updatedItem) {
        return res.status(409).json({
          message: "Only available items can be edited.",
        });
      }

      res.status(200).json({
        message: "Item updated successfully! ðŸ’—",
        item: updatedItem,
      });

    } catch (error) {
      res.status(
        error.name === "ValidationError" ? 400 : 500
      ).json({
        message: "Failed to update item.",
      });
    }
  }
);

// =====================================
// DELETE A LISTING
// =====================================

app.delete(
  "/api/items/:id",
  protect,
  validateId,
  async (req, res) => {
    try {
      const item = await Item.findById(req.params.id);

      if (!item) {
        return res.status(404).json({
          message: "Item not found.",
        });
      }

      if (
        !item.owner ||
        item.owner.toString() !== req.user._id.toString()
      ) {
        return res.status(403).json({
          message: "You can only delete your own listings.",
        });
      }

      const deletedItem = await Item.findOneAndDelete({
        _id: req.params.id,
        owner: req.user._id,
        status: "Available",
      });

      if (!deletedItem) {
        return res.status(409).json({
          message: "Only available items can be deleted.",
        });
      }

      res.status(200).json({
        message: "Item deleted successfully.",
      });

    } catch (error) {
      res.status(500).json({
        message: "Failed to delete item.",
      });
    }
  }
);

// =====================================
// COMMUNITY IMPACT ANALYTICS
// =====================================

app.get("/api/impact", async (req, res) => {
  try {
    const [
      totalItems,
      availableItems,
      pendingRequests,
      claimedItems,
      totalMembers,
      categoryStats,
      monthlyStats,
    ] = await Promise.all([

      // Total existing listings
      Item.countDocuments(),

      // Available donations
      Item.countDocuments({
        status: "Available",
      }),

      // Pending requests
      Item.countDocuments({
        status: "Requested",
      }),

      // Approved donations
      Item.countDocuments({
        status: "Claimed",
      }),

      // Registered members
      User.countDocuments(),

      // Category-wise statistics
      Item.aggregate([
        {
          $group: {
            _id: "$category",
            total: {
              $sum: 1,
            },
            claimed: {
              $sum: {
                $cond: [
                  {
                    $eq: ["$status", "Claimed"],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
        {
          $sort: {
            total: -1,
          },
        },
      ]),

      // Sharing activity over the last 180 days
      Item.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(
                Date.now() -
                180 * 24 * 60 * 60 * 1000
              ),
            },
          },
        },
        {
          $group: {
            _id: {
              year: {
                $year: "$createdAt",
              },
              month: {
                $month: "$createdAt",
              },
            },
            total: {
              $sum: 1,
            },
          },
        },
        {
          $sort: {
            "_id.year": 1,
            "_id.month": 1,
          },
        },
      ]),
    ]);

    // Percentage of listings with approved requests

    const approvalRate =
      totalItems > 0
        ? Math.round(
            (claimedItems / totalItems) * 100
          )
        : 0;

    // Include all four categories, even when empty

    const categories = [
      "Books",
      "Clothing",
      "Food",
      "Essentials",
    ].map((category) => {
      const result = categoryStats.find(
        (entry) => entry._id === category
      );

      return {
        category,
        total: result?.total || 0,
        claimed: result?.claimed || 0,
      };
    });

    // Format monthly activity

    const monthlyActivity = monthlyStats.map(
      (entry) => ({
        year: entry._id.year,
        month: entry._id.month,
        total: entry.total,
      })
    );

    // Return analytics response

    res.status(200).json({
      totalItems,
      availableItems,
      pendingRequests,
      claimedItems,
      totalMembers,
      approvalRate,
      categories,
      monthlyActivity,
    });

  } catch (error) {
    console.error(
      "Impact analytics error:",
      error.message
    );

    res.status(500).json({
      message:
        "Failed to retrieve community impact statistics.",
    });
  }
});

// =====================================
// START SERVER
// =====================================

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(
        `Kindora API running at http://localhost:${PORT}`
      );
    });

  } catch (error) {
    console.error(
      "Server startup failed:",
      error.message
    );
  }
};

startServer();

