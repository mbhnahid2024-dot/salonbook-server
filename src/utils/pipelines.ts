import type { Document } from "mongodb";

export const appointmentPipeline = (match: Document = {}): Document[] => [
  { $match: match },
  { $sort: { createdAt: -1 } },
  {
    $lookup: {
      from: "services",
      localField: "serviceId",
      foreignField: "_id",
      as: "service",
    },
  },
  {
    $lookup: {
      from: "user",
      localField: "customerId",
      foreignField: "_id",
      as: "customer",
    },
  },
  { $unwind: { path: "$service", preserveNullAndEmptyArrays: true } },
  { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },
  {
    $project: {
      serviceId: 1,
      customerId: 1,
      appointmentDate: 1,
      timeSlot: 1,
      message: 1,
      servicePrice: 1,
      paymentStatus: 1,
      status: 1,
      createdAt: 1,
      "service.serviceName": 1,
      "service.image": 1,
      "service.category": 1,
      "service.duration": 1,
      "customer.name": 1,
      "customer.email": 1,
      "customer.image": 1,
      "customer.phone": 1,
    },
  },
];

export const transactionPipeline = (match: Document = {}): Document[] => [
  { $match: match },
  { $sort: { createdAt: -1 } },
  {
    $lookup: {
      from: "appointments",
      localField: "appointmentId",
      foreignField: "_id",
      as: "appointment",
    },
  },
  { $unwind: { path: "$appointment", preserveNullAndEmptyArrays: true } },
  {
    $lookup: {
      from: "services",
      localField: "appointment.serviceId",
      foreignField: "_id",
      as: "service",
    },
  },
  {
    $lookup: {
      from: "user",
      localField: "customerId",
      foreignField: "_id",
      as: "customer",
    },
  },
  { $unwind: { path: "$service", preserveNullAndEmptyArrays: true } },
  { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },
  {
    $project: {
      amount: 1,
      currency: 1,
      stripeSessionId: 1,
      status: 1,
      createdAt: 1,
      "appointment.appointmentDate": 1,
      "appointment.timeSlot": 1,
      "service.serviceName": 1,
      "customer.name": 1,
      "customer.email": 1,
    },
  },
];
