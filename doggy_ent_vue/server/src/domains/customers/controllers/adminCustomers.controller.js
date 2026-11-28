import { apiError } from '../../../shared/utils/apiError.js'
import {
  deactivateAdminCustomer,
  fetchAdminCustomerById,
  fetchAdminCustomerSessions,
  fetchAdminCustomers,
  queueAdminCustomerPasswordReset,
  queueAdminCustomerVerification,
  reactivateAdminCustomer,
  signOutAdminCustomerSessions,
} from '../services/adminCustomers.service.js'

function handleCustomerError(res, error, fallbackMessage) {
  const failure = apiError(error, fallbackMessage)
  return res.status(failure.statusCode).json({
    success: false,
    message: failure.message,
  })
}

export async function getAdminCustomersController(req, res) {
  try {
    const customers = await fetchAdminCustomers()

    return res.json({
      success: true,
      result: customers,
    })
  }
  catch (error) {
    return handleCustomerError(
      res,
      error,
      'Unable to load customers.',
    )
  }
}

export async function getAdminCustomerController(req, res) {
  try {
    const customer = await fetchAdminCustomerById(
      req.params.customerId,
    )

    return res.json({
      success: true,
      result: customer,
    })
  }
  catch (error) {
    return handleCustomerError(
      res,
      error,
      'Unable to load customer.',
    )
  }
}

export async function getAdminCustomerSessionsController(req, res) {
  try {
    const result = await fetchAdminCustomerSessions(req.params.customerId)
    return res.json({ success: true, result })
  } catch (error) {
    return handleCustomerError(res, error, 'Unable to load customer sessions.')
  }
}

export async function revokeAdminCustomerSessionsController(req, res) {
  if (req.body?.confirm !== true) {
    return res.status(400).json({ success: false, message: 'Confirm sign-out of all customer sessions.' })
  }
  try {
    const result = await signOutAdminCustomerSessions(req.params.customerId, req.admin)
    return res.json({ success: true, result })
  } catch (error) {
    return handleCustomerError(res, error, 'Unable to sign out customer sessions.')
  }
}

export async function deactivateAdminCustomerController(req, res) {
  try {
    const customer = await deactivateAdminCustomer(
      req.params.customerId,
      req.admin,
    )

    return res.json({
      success: true,
      result: customer,
    })
  }
  catch (error) {
    return handleCustomerError(
      res,
      error,
      'Unable to deactivate customer.',
    )
  }
}

export async function reactivateAdminCustomerController(req, res) {
  try {
    const customer = await reactivateAdminCustomer(
      req.params.customerId,
      req.admin,
    )

    return res.json({
      success: true,
      result: customer,
    })
  }
  catch (error) {
    return handleCustomerError(
      res,
      error,
      'Unable to reactivate customer.',
    )
  }
}

export async function queueCustomerVerificationController(req, res) {
  try {
    const result = await queueAdminCustomerVerification(
      req.params.customerId,
    )

    return res.json({
      success: true,
      result,
    })
  }
  catch (error) {
    return handleCustomerError(
      res,
      error,
      'Unable to queue verification email.',
    )
  }
}

export async function queueCustomerPasswordResetController(req, res) {
  try {
    const result = await queueAdminCustomerPasswordReset(
      req.params.customerId,
    )

    return res.json({
      success: true,
      result,
    })
  }
  catch (error) {
    return handleCustomerError(
      res,
      error,
      'Unable to queue password reset email.',
    )
  }
}
