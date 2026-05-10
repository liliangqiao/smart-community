package com.serene.order.dto;

import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/**
 * 数据传输对象（DTO），代表生成新账单的请求
 * 在通过账单 API 端点创建账单时用作请求体
 * 包含定义账单所需的所有属性，包括业主信息、房产详情，
 * 以及水、电、燃气、停车费和其他费用的明细
 * 通过 Jakarta Validation 注解进行验证，以确保必填字段存在
 */
public class BillGenerateRequest {

    private String ownerName;
    private String ownerPhone;
    private String propertyAddress;

    @NotNull(message = "propertyArea is required")
    private BigDecimal propertyArea;

    @NotNull(message = "unitPrice is required")
    private BigDecimal unitPrice;

    private String billingPeriod;
    private BigDecimal waterFee;
    private BigDecimal electricityFee;
    private BigDecimal gasFee;
    private BigDecimal parkingFee;
    private BigDecimal otherFees;

    /**
     * Creates a new BillGenerateRequest instance.
     */
    public BillGenerateRequest() {
    }

    /**
     * Gets owner name.
     * @return the resulting string value
     */
    public String getOwnerName() {
        return ownerName;
    }

    /**
     * Sets owner name.
     *
     * @param ownerName the owner name
     */
    public void setOwnerName(String ownerName) {
        this.ownerName = ownerName;
    }

    /**
     * Gets owner phone.
     * @return the resulting string value
     */
    public String getOwnerPhone() {
        return ownerPhone;
    }

    /**
     * Sets owner phone.
     *
     * @param ownerPhone the owner phone number
     */
    public void setOwnerPhone(String ownerPhone) {
        this.ownerPhone = ownerPhone;
    }

    /**
     * Gets property address.
     * @return the resulting string value
     */
    public String getPropertyAddress() {
        return propertyAddress;
    }

    /**
     * Sets property address.
     *
     * @param propertyAddress the property address
     */
    public void setPropertyAddress(String propertyAddress) {
        this.propertyAddress = propertyAddress;
    }

    /**
     * Gets property area.
     * @return the resulting value
     */
    public BigDecimal getPropertyArea() {
        return propertyArea;
    }

    /**
     * Sets property area.
     *
     * @param propertyArea the property area
     */
    public void setPropertyArea(BigDecimal propertyArea) {
        this.propertyArea = propertyArea;
    }

    /**
     * Gets unit price.
     * @return the resulting value
     */
    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    /**
     * Sets unit price.
     *
     * @param unitPrice the unit price
     */
    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    /**
     * Gets billing period.
     * @return the resulting string value
     */
    public String getBillingPeriod() {
        return billingPeriod;
    }

    /**
     * Sets billing period.
     *
     * @param billingPeriod the billing period
     */
    public void setBillingPeriod(String billingPeriod) {
        this.billingPeriod = billingPeriod;
    }

    /**
     * Gets water fee.
     * @return the resulting value
     */
    public BigDecimal getWaterFee() {
        return waterFee;
    }

    /**
     * Sets water fee.
     *
     * @param waterFee the water fee
     */
    public void setWaterFee(BigDecimal waterFee) {
        this.waterFee = waterFee;
    }

    /**
     * Gets electricity fee.
     * @return the resulting value
     */
    public BigDecimal getElectricityFee() {
        return electricityFee;
    }

    /**
     * Sets electricity fee.
     *
     * @param electricityFee the electricity fee
     */
    public void setElectricityFee(BigDecimal electricityFee) {
        this.electricityFee = electricityFee;
    }

    /**
     * Gets gas fee.
     * @return the resulting value
     */
    public BigDecimal getGasFee() {
        return gasFee;
    }

    /**
     * Sets gas fee.
     *
     * @param gasFee the gas fee
     */
    public void setGasFee(BigDecimal gasFee) {
        this.gasFee = gasFee;
    }

    /**
     * Gets parking fee.
     * @return the resulting value
     */
    public BigDecimal getParkingFee() {
        return parkingFee;
    }

    /**
     * Sets parking fee.
     *
     * @param parkingFee the parking fee
     */
    public void setParkingFee(BigDecimal parkingFee) {
        this.parkingFee = parkingFee;
    }

    /**
     * Gets other fees.
     * @return the resulting value
     */
    public BigDecimal getOtherFees() {
        return otherFees;
    }

    /**
     * Sets other fees.
     *
     * @param otherFees the other fees
     */
    public void setOtherFees(BigDecimal otherFees) {
        this.otherFees = otherFees;
    }
}
